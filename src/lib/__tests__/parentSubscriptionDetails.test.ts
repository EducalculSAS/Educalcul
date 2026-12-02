import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ authAdmin: vi.fn(), customersList: vi.fn() }));

vi.mock("@/lib/supabaseClient", () => {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq", "in", "update", "upsert"]) chain[m] = () => chain;
  chain.maybeSingle = async () => ({ data: null, error: null });
  chain.single = async () => ({ data: null, error: null });
  return { supabaseAdmin: { from: () => chain, auth: { admin: { getUserById: state.authAdmin } } } };
});
vi.mock("@/lib/stripe", () => ({
  stripe: { customers: { list: state.customersList }, subscriptions: { list: vi.fn(), retrieve: vi.fn() }, invoices: { list: vi.fn() } },
  subscriptionPeriodEnd: () => null,
}));

import { fetchParentSubscriptionDetails } from "@/lib/parentSubscriptionDetails";

describe("fetchParentSubscriptionDetails : parent sans abonnement", () => {
  beforeEach(() => { state.authAdmin.mockReset(); state.customersList.mockReset(); });

  it("répond « aucun abonnement » (et non une erreur) quand Stripe est en panne", async () => {
    state.authAdmin.mockResolvedValue({ data: { user: { email: "parent@example.com" } } });
    state.customersList.mockRejectedValue(new Error("connect ECONNREFUSED"));
    await expect(fetchParentSubscriptionDetails("auth-1")).resolves.toEqual({ subscription: null, invoices: [] });
  });

  it("répond « aucun abonnement » quand l'annuaire d'authentification est en panne", async () => {
    state.authAdmin.mockRejectedValue(new Error("fetch failed"));
    await expect(fetchParentSubscriptionDetails("auth-1")).resolves.toEqual({ subscription: null, invoices: [] });
  });

  it("répond « aucun abonnement » quand Stripe ne connaît pas ce parent", async () => {
    state.authAdmin.mockResolvedValue({ data: { user: { email: "parent@example.com" } } });
    state.customersList.mockResolvedValue({ data: [] });
    await expect(fetchParentSubscriptionDetails("auth-1")).resolves.toEqual({ subscription: null, invoices: [] });
  });
});
