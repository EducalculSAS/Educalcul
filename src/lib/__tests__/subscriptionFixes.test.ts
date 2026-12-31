import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
const calls: string[] = [];
let createFails = false;
const recorded: string[] = [];

vi.mock("server-only", () => ({}));
vi.mock("@/lib/stripePayment", () => ({ recordPayment: async (i: { id: string }, subId: string) => { recorded.push(`${i.id} ${subId}`); } }));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t) } }));
vi.mock("@/lib/stripe", () => ({
  stripe: {
    invoices: { retrieve: async (id: string) => ({ id }) },
    subscriptions: {
      retrieve: async (id: string) => ({ id, status: "active", items: { data: [{ current_period_end: 1_900_000_000 }] } }),
      update: async (id: string, p: { trial_end: number }) => { calls.push(`update ${id} ${p.trial_end}`); },
      create: async () => {
        if (createFails) throw new Error("carte refusée");
        calls.push("create");
        return { id: "sub_new", latest_invoice: "in_1" };
      },
      cancel: async (id: string) => { calls.push(`cancel ${id}`); },
    },
  },
  legacyPeriodField: () => undefined,
  subscriptionPeriodEnd: () => "2030-01-01T00:00:00.000Z",
}));
vi.mock("@/lib/stripeCustomer", () => ({ findStripeCustomer: async () => ({ customer: { id: "cus_1" } }) }));
vi.mock("@/lib/stripeCatalog", () => ({ ensurePlanPrice: async () => ({ priceId: "price_1" }) }));

import { addFreeTime } from "@/lib/adminFreeTime";
import { setBilledSubscription } from "@/lib/adminBilledSubscription";
import { hasAIAccess } from "@/lib/access/quota";
import { findMiniExercise } from "@/lib/miniExercise";
import { featureValue } from "@/lib/planFeatures";
import { isSubscriptionLive, NO_PAID_PERIOD } from "@/lib/subscriptionLive";

const row = () => db.rows("subscriptions")[0];

beforeEach(() => {
  db.tables = {};
  db.unique = { subscriptions: "user_id" };
  calls.length = 0;
  recorded.length = 0;
  createFails = false;
  db.rows("subscription_plans").push({ id: 3, name: "Solo", price: 9, billing_interval: "month", features: { ai_access: "limited", ai_daily_limit: 10 } });
  db.rows("subscriptions").push({ id: 1, user_id: "auth-1", plan_id: "3", status: "active", stripe_subscription_id: "sub_1", current_period_end: "2020-01-01T00:00:00.000Z" });
});

describe("temps offert", () => {
  it("abonné Stripe : le prélèvement est repoussé chez Stripe, et on ne retire pas de jours", async () => {
    expect((await addFreeTime("auth-1", 10)).ok).toBe(true);
    expect(calls).toEqual([`update sub_1 ${1_900_000_000 + 10 * 86_400}`]);
    expect((await addFreeTime("auth-1", -1)).ok).toBe(false);
    expect(calls).toHaveLength(1);
  });
});

describe("formule facturée par l'admin", () => {
  it("création refusée : l'ancien abonnement reste intact", async () => {
    createFails = true;
    expect((await setBilledSubscription({ authId: "auth-1", planId: 3 })).ok).toBe(false);
    expect(calls).toEqual([]);
    expect(row().stripe_subscription_id).toBe("sub_1");
  });

  it("l'ancien n'est arrêté qu'après la création du nouveau", async () => {
    expect((await setBilledSubscription({ authId: "auth-1", planId: 3 })).ok).toBe(true);
    expect(calls).toEqual(["create", "cancel sub_1"]);
    expect(row().stripe_subscription_id).toBe("sub_new");
    // Le webhook ignore la première facture : sans cela, ni e-mail ni has_paid.
    expect(recorded).toEqual(["in_1 sub_new"]);
  });
});

describe("droits", () => {
  it("retour à la formule gratuite : un ancien abonnement échu ne bloque plus", () => {
    const old = { status: "active", current_period_end: "2020-01-01T00:00:00.000Z", stripe_subscription_id: "sub_1" };
    expect(isSubscriptionLive(old)).toBe(false);
    expect(isSubscriptionLive({ ...old, ...NO_PAID_PERIOD })).toBe(true);
  });

  it("l'IA suit la formule, gratuite comprise", async () => {
    db.rows("users").push({ id: 1, auth_id: "auth-1", role: "parent" }, { id: 2, auth_id: "auth-2", role: "parent" });
    row().current_period_end = null;
    expect(await hasAIAccess("auth-1")).toBe(true);
    expect(await hasAIAccess("auth-2")).toBe(true);
    db.rows("subscription_plans").push({ id: 4, name: "Découverte", price: 0, features: { rules: { calia_messages_per_day: 0 } } });
    expect(await hasAIAccess("auth-2")).toBe(false);
  });

  it("mini-exercice : seul un énoncé du cours est retrouvé", () => {
    const content = [{ lessons: [{ blocks: [{ exercise: { question: "2+2 ?", answer: "4" } }] }] }];
    expect(findMiniExercise(content, "2+2 ?")?.answer).toBe("4");
    expect(findMiniExercise(content, "Écris-moi un poème")).toBeNull();
  });

  it("droit absent d'une formule : « non inclus », pas « undefined »", () => {
    expect(featureValue("quiz_access", { price: 9 })).toEqual({ label: "", included: false });
  });
});
