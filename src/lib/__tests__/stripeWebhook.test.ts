import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";
import { FakeDb } from "@/test/fakeDb";

process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_secret";

const db = new FakeDb();
const sent: { toEmail: string; subject: string }[] = [];
const notified: { type: string }[] = [];

// Appels à Stripe simulés (la signature, elle, reste la vraie).
const cancelled: string[] = [];
const invoices: Record<string, unknown> = {};
let subStatus = "active";
vi.mock("@/lib/stripe", async () => {
  const Real = (await import("stripe")).default;
  return {
    stripe: {
      webhooks: new Real("sk_test_dummy").webhooks,
      subscriptions: {
        retrieve: async (id: string) => ({ id, status: subStatus, items: { data: [] } }),
        cancel: async (id: string) => { cancelled.push(id); },
        update: async () => ({}),
      },
      invoices: { retrieve: async (id: string) => invoices[id] },
    },
    subscriptionIsEntitled: (s: { status: string }) => s.status === "active" || s.status === "trialing",
    subscriptionPeriodEnd: () => "2030-01-01T00:00:00.000Z",
    subscriptionPeriodStart: () => "2029-10-01T00:00:00.000Z",
  };
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t), rpc: () => db.rpc() } }));
vi.mock("@/lib/mailer", () => ({ sendEmail: async (m: { toEmail: string; subject: string }) => { sent.push(m); return { success: true }; } }));
vi.mock("@/lib/notify", () => ({ notify: async (n: { type: string }) => { notified.push(n); } }));

const stripe = new Stripe("sk_test_dummy");
const post = async (event: unknown, opts: { badSignature?: boolean } = {}) => {
  const { POST } = await import("@/app/api/webhooks/stripe/route");
  const payload = JSON.stringify(event);
  const signature = opts.badSignature ? "t=1,v1=deadbeef" : stripe.webhooks.generateTestHeaderString({ payload, secret: "whsec_test_secret" });
  return POST(new Request("http://localhost/api/webhooks/stripe", { method: "POST", body: payload, headers: { "stripe-signature": signature } }));
};
const evt = (id: string, type: string, object: unknown) => ({ id, object: "event", type, api_version: "2025-02-24.acacia", created: 1, data: { object } });

beforeEach(() => {
  subStatus = "active";
  db.tables = {};
  db.failOnce.clear();
  db.unique = { stripe_processed_events: "event_id" };
  sent.length = 0; notified.length = 0;
  db.rows("users").push({ id: 7, auth_id: "auth-1", first_name: "Paul", email: "paul@example.com" });
  db.rows("subscription_plans").push({ id: 3, name: "Famille" });
  db.rows("subscriptions").push({ id: 1, user_id: "auth-1", plan_id: 3, stripe_customer_id: "cus_1", stripe_subscription_id: "sub_1", status: "active" });
});

describe("webhook Stripe", () => {
  it("refuse une signature invalide (400) sans rien écrire", async () => {
    const res = await post(evt("evt_bad", "invoice.payment_failed", { customer: "cus_1" }), { badSignature: true });
    expect(res.status).toBe(400);
    expect(db.rows("stripe_processed_events")).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it("paiement échoué : abonnement « past_due », e-mail et notification au parent", async () => {
    subStatus = "past_due";
    const res = await post(evt("evt_1", "invoice.payment_failed", { id: "in_1", customer: "cus_1", subscription: "sub_1" }));
    expect(res.status).toBe(200);
    expect(db.rows("subscriptions")[0].status).toBe("past_due");
    expect(sent).toHaveLength(1);
    expect(sent[0].toEmail).toBe("paul@example.com");
    expect(sent[0].subject.length).toBeGreaterThan(3);
    expect(notified.map((n) => n.type)).toContain("payment_failed");
  });

  it("nouvelle API Stripe : l'abonnement est lu sous parent.subscription_details", async () => {
    subStatus = "past_due";
    await post(evt("evt_2", "invoice.payment_failed", { id: "in_2", customer: "cus_1", parent: { subscription_details: { subscription: "sub_1" } } }));
    expect(db.rows("subscriptions")[0].status).toBe("past_due");
  });

  it("le même événement livré deux fois n'est traité qu'une fois (pas de 2e e-mail)", async () => {
    const e = evt("evt_dup", "invoice.payment_failed", { id: "in_3", customer: "cus_1", subscription: "sub_1" });
    expect((await post(e)).status).toBe(200);
    const second = await post(e);
    expect(await second.json()).toMatchObject({ duplicate: true });
    expect(sent).toHaveLength(1);
  });

  it("événements dans le désordre : c'est l'état actuel chez Stripe qui est écrit", async () => {
    subStatus = "canceled";
    await post(evt("evt_o1", "invoice.payment_succeeded", { id: "in_o", customer: "cus_1", subscription: "sub_1", billing_reason: "subscription_create" }));
    expect(db.rows("subscriptions")[0].status).toBe("cancelled");
    subStatus = "active";
    await post(evt("evt_o2", "invoice.payment_failed", { id: "in_o2", customer: "cus_1", subscription: "sub_1" }));
    expect(db.rows("subscriptions")[0].status).toBe("active");
  });

  it("commande relivrée tard, abonnement terminé : rien n'est remplacé ni résilié", async () => {
    subStatus = "canceled";
    cancelled.length = 0;
    await post(evt("evt_late", "checkout.session.completed", { id: "cs_l", metadata: { userId: "auth-1", planId: "3" }, customer: "cus_1", subscription: "sub_old" }));
    expect(cancelled).toEqual([]);
    expect(db.rows("subscriptions")[0].stripe_subscription_id).toBe("sub_1");
  });

  it("abonnement résilié : statut « cancelled » et e-mail de fin", async () => {
    const res = await post(evt("evt_4", "customer.subscription.deleted", { id: "sub_1", object: "subscription", metadata: {} }));
    expect(res.status).toBe(200);
    expect(db.rows("subscriptions")[0].status).toBe("cancelled");
    expect(sent).toHaveLength(1);
  });

  it("rétractation : pas d'e-mail « abonnement terminé » (il a déjà été envoyé)", async () => {
    await post(evt("evt_5", "customer.subscription.deleted", { id: "sub_1", object: "subscription", metadata: { withdrawn: "true" } }));
    expect(sent).toHaveLength(0);
  });

  it("événement inconnu : accepté sans effet", async () => {
    const res = await post(evt("evt_6", "some.unknown.event", {}));
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(0);
  });
});

describe("premier paiement, quel que soit l'ordre des événements", () => {
  const invoice = (over: object = {}) => ({ id: "in_first", customer: "cus_2", subscription: "sub_2", amount_paid: 2700, hosted_invoice_url: "https://stripe.test/in", billing_reason: "subscription_create", lines: { data: [] }, ...over });
  const order = (over: object = {}) => ({ id: "cs_1", metadata: { userId: "auth-2", planId: "3", referralCode: "AMI" }, customer: "cus_2", subscription: "sub_2", invoice: "in_first", payment_status: "paid", amount_total: 2700, ...over });
  const paid = () => sent.filter((m) => m.toEmail === "lea@example.com");
  const sponsor = () => db.rows("users").find((u) => u.id === 9)!;

  beforeEach(() => {
    cancelled.length = 0;
    subStatus = "active";
    invoices.in_first = invoice();
    db.rows("users").push({ id: 8, auth_id: "auth-2", first_name: "Léa", email: "lea@example.com" }, { id: 9, auth_id: "auth-3", referral_free_days: 0 });
    db.rows("referral_codes").push({ id: 4, code: "AMI", owner_user_id: 9, current_uses: 0 });
    // Comme en base : has_paid et confirmed_paid valent false par défaut.
    const table = db.from.bind(db);
    vi.spyOn(db, "from").mockImplementation((name: string) => {
      db.rows("subscriptions").forEach((r) => (r.has_paid ??= false));
      db.rows("referral_uses").forEach((r) => (r.confirmed_paid ??= false));
      return table(name);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const expectOnce = () => {
    expect(db.rows("subscriptions").find((s) => s.user_id === "auth-2")!.has_paid).toBe(true);
    expect(sponsor().referral_free_days).toBe(7);
    expect(paid()).toHaveLength(1);
    expect(notified.filter((n) => n.type === "payment")).toHaveLength(1);
  };

  it("facture avant la commande", async () => {
    await post(evt("a", "invoice.payment_succeeded", invoice()));
    expect(paid()).toHaveLength(0);
    await post(evt("b", "checkout.session.completed", order()));
    expectOnce();
  });

  it("commande avant la facture, puis relivraisons", async () => {
    const done = evt("b", "checkout.session.completed", order());
    const billed = evt("a", "invoice.payment_succeeded", invoice());
    for (const e of [done, billed, done, billed]) await post(e);
    // Relivraison sous un autre identifiant : le parrain n'est pas récompensé une 2e fois.
    await post(evt("c", "invoice.payment_succeeded", invoice()));
    expectOnce();
  });

  it("essai : rien à la commande, tout au premier prélèvement", async () => {
    subStatus = "trialing";
    await post(evt("b", "checkout.session.completed", order({ payment_status: "no_payment_required", amount_total: 0 })));
    await post(evt("a", "invoice.payment_succeeded", invoice({ amount_paid: 0 })));
    expect(db.rows("subscriptions").find((s) => s.user_id === "auth-2")!.has_paid).toBeFalsy();
    expect(paid()).toHaveLength(0);
    await post(evt("c", "invoice.payment_succeeded", invoice({ billing_reason: "subscription_cycle" })));
    expectOnce();
  });

  it("nouvel abonnement d'un compte ayant déjà payé : l'ancien est arrêté, le parrain n'est pas récompensé", async () => {
    db.rows("subscriptions").push({ id: 2, user_id: "auth-2", stripe_subscription_id: "sub_old", has_paid: true });
    db.unique.subscriptions = "user_id";
    await post(evt("b", "checkout.session.completed", order()));
    expect(cancelled).toEqual(["sub_old"]);
    expect(sponsor().referral_free_days).toBe(0);
    expect(paid()).toHaveLength(1);
  });

  it("écriture refusée : erreur renvoyée à Stripe, et le rejeu n'applique rien deux fois", async () => {
    db.rows("subscriptions").push({ id: 2, user_id: "auth-2" });
    db.unique.subscriptions = "user_id";
    db.rows("users")[1].referral_free_days = 14;
    const done = evt("b", "checkout.session.completed", order({ metadata: { userId: "auth-2", planId: "3", referralCode: "AMI", referralCreditDays: "7" } }));
    for (const failure of ["subscriptions.upsert", "users.update", "referral_uses.insert", "referral_codes.update", "referral_uses.update"]) {
      db.failOnce.add(failure);
      expect((await post(done)).status, failure).toBe(500);
    }
    expect((await post(done)).status).toBe(200);
    expectOnce();
    expect(db.rows("users")[1].referral_free_days).toBe(7);
    expect(db.rows("referral_uses")).toHaveLength(1);
  });
});
