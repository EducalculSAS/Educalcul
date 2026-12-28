import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ row: null as unknown, upsert: vi.fn() }));

vi.mock("@/lib/supabaseClient", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        upsert: state.upsert,
        maybeSingle: async () => ({ data: table === "subscription_plans" ? { name: "Solo", billing_interval: "month" } : state.row, error: null }),
      };
      return chain;
    },
  },
}));
vi.mock("@/lib/cosmeticEntitlements", () => ({ reconcileCosmeticsForFamily: vi.fn(async () => 0) }));

import { grantOfferedSubscription, resolveSubscriptionOwner } from "@/lib/adminGrantSubscription";

describe("grantOfferedSubscription", () => {
  beforeEach(() => { state.upsert.mockReset().mockResolvedValue({ error: null }); });

  it.each(["active", "trialing", "past_due"])("refuse d'écraser un abonnement Stripe en cours (%s)", async (status) => {
    state.row = { status, stripe_subscription_id: "sub_1" };
    expect((await grantOfferedSubscription({ authId: "a", planId: 2 })).ok).toBe(false);
    expect(state.upsert).not.toHaveBeenCalled();
  });

  it("offre la formule quand l'abonnement Stripe est résilié", async () => {
    state.row = { status: "canceled", stripe_subscription_id: "sub_1" };
    expect((await grantOfferedSubscription({ authId: "a", planId: 2 })).ok).toBe(true);
    expect(state.upsert).toHaveBeenCalledOnce();
  });
});

describe("resolveSubscriptionOwner", () => {
  it("vise le parent d'un élève rattaché", async () => {
    state.row = { id: 7, auth_id: "parent-auth", first_name: "A", last_name: "B", email: null };
    const owner = await resolveSubscriptionOwner({ auth_id: "child-auth", role: "child", parent_id: 7 });
    expect(owner.authId).toBe("parent-auth");
    expect(owner.parent?.id).toBe(7);
  });

  it("garde le compte lui-même sans parent", async () => {
    await expect(resolveSubscriptionOwner({ auth_id: "child-auth", role: "child", parent_id: null })).resolves.toEqual({ authId: "child-auth", parent: null });
  });
});
