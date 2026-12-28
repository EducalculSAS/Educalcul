import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
const stripeSub = vi.hoisted(() => ({ status: "active", start_date: 0, cancel_at_period_end: false }));
const sent: { toEmail: string; textPart: string }[] = [];

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t), rpc: () => db.rpc(), auth: { admin: { getUserById: async () => ({ data: { user: null } }) } } } }));
vi.mock("@/lib/apiAuth", () => ({ getAuthenticatedUser: async () => ({ authId: "me", role: "parent" }), getAuthIdentityOnly: async () => null, getClientIp: () => "1" }));
vi.mock("@/lib/mailer", () => ({ sendEmail: async (m: { toEmail: string; textPart: string }) => { sent.push(m); return { success: true }; } }));
vi.mock("@/lib/stripe", () => ({ stripe: { customers: { retrieve: async (id: string) => ({ id }) }, subscriptions: { retrieve: async () => stripeSub } } }));

import { sendRenewalReminders } from "@/lib/renewalReminders";
import { canWithdraw } from "@/lib/withdrawal";

const post = (path: string, body: object) => new Request(`http://localhost${path}`, { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
  db.tables = {
    subscriptions: [{ id: 1, user_id: "me", stripe_subscription_id: "sub_me", status: "active" }],
  };
  Object.assign(stripeSub, { status: "active", start_date: Date.now() / 1000 - 86_400, cancel_at_period_end: false });
  sent.length = 0;
});

describe("bouton « Se rétracter du contrat »", () => {
  const row = () => db.rows("subscriptions")[0];

  it("pendant 14 jours, même déjà résilié", async () => {
    expect(await canWithdraw("me")).toBe(true);
    stripeSub.cancel_at_period_end = true;
    expect(await canWithdraw("me")).toBe(true);
  });

  it("jamais après 14 jours", async () => {
    stripeSub.start_date -= 14 * 86_400;
    expect(await canWithdraw("me")).toBe(false);
  });

  it.each([
    ["rétracté ou terminé", { status: "cancelled" }],
    ["gratuit ou accès offert", { stripe_subscription_id: null }],
  ])("jamais : %s", async (_name, change) => {
    Object.assign(row(), change);
    expect(await canWithdraw("me")).toBe(false);
  });
});

describe("paiement sans accord sur les CGV", () => {
  it.each([[{ planId: 3 }], [{ planId: 3, acceptCgv: "oui" }], [{ customConfig: { config: {} } }]])("refusé (400) : %o", async (body) => {
    db.rows("subscription_plans").push({ id: 3, price: 39, is_active: true });
    const { POST } = await import("@/app/api/create-checkout-session/route");
    const res = await POST(post("/api/create-checkout-session", { email: "p@example.test", ...body }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("CGV");
  });
});

describe("rappel de reconduction", () => {
  const now = Date.parse("2027-01-01T00:00:00Z");
  const end = "2027-02-15T00:00:00.000Z";

  beforeEach(() => {
    db.tables = {
      subscription_plans: [{ id: 1, name: "Solo", billing_interval: "month" }, { id: 2, name: "Family", billing_interval: "quarter" }],
      users: [{ auth_id: "m", email: "mois@example.test" }, { auth_id: "t", email: "trimestre@example.test" }],
      subscriptions: [["m", 1], ["t", 2]].map(([user_id, plan_id], id) => ({ id, user_id, plan_id, status: "active", cancel_at_period_end: false, stripe_subscription_id: `sub_${id}`, current_period_end: end })),
    };
  });

  it("trimestriel prévenu une seule fois, mensuel jamais", async () => {
    expect(await sendRenewalReminders(now)).toBe(1);
    expect(await sendRenewalReminders(now + 86_400_000)).toBe(0);
    expect(sent.map((m) => m.toEmail)).toEqual(["trimestre@example.test"]);
    expect(sent[0].textPart).toContain("3 mois");
  });
});
