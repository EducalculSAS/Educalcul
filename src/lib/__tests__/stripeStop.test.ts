import { describe, expect, it, vi } from "vitest";

let error: object | null = null;
let status = "active";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));
vi.mock("@/lib/stripe", () => ({
  stripe: { subscriptions: { cancel: async () => { if (error) throw error; }, retrieve: async () => ({ status }) } },
}));

import { stopSubscription } from "@/lib/replaceSubscription";
import { isPayingSubscriber } from "@/lib/subscriptionRule";

describe("arrêt chez Stripe", () => {
  it("une panne remonte ; introuvable ou déjà annulé, non", async () => {
    error = new Error("panne");
    await expect(stopSubscription("sub_1")).rejects.toThrow("panne");
    status = "canceled";
    await expect(stopSubscription("sub_1")).resolves.toBeUndefined();
    status = "active";
    error = { code: "resource_missing", message: "No such subscription" };
    await expect(stopSubscription("sub_1")).resolves.toBeUndefined();
  });

  it("la formule gratuite n'est pas un abonnement payant", () => {
    const free = new Set(["1"]);
    expect(isPayingSubscriber({ plan_id: "1", stripe_subscription_id: null }, free)).toBe(false);
    expect(isPayingSubscriber({ plan_id: "2", stripe_subscription_id: null }, free)).toBe(true);
    expect(isPayingSubscriber(null, free)).toBe(false);
  });
});
