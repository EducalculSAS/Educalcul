import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ authAdmin: vi.fn(), customersList: vi.fn(), subscriptionsList: vi.fn(), upsert: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq", "in", "update"]) chain[m] = () => chain;
  chain.upsert = (row: unknown) => { state.upsert(row); return chain; };
  chain.maybeSingle = async () => ({ data: null, error: null });
  chain.single = async () => ({ data: null, error: null });
  return { supabaseAdmin: { from: () => chain, auth: { admin: { getUserById: state.authAdmin } } } };
});
vi.mock("@/lib/stripe", () => ({
  stripe: { customers: { list: state.customersList }, subscriptions: { list: state.subscriptionsList, retrieve: vi.fn() }, invoices: { list: vi.fn() } },
  subscriptionPeriodEnd: () => null,
  subscriptionPeriodStart: () => null,
}));

import { fetchParentSubscriptionDetails } from "@/lib/parentSubscriptionDetails";

describe("fetchParentSubscriptionDetails : parent sans abonnement", () => {
  beforeEach(() => { state.authAdmin.mockReset(); state.customersList.mockReset(); state.subscriptionsList.mockReset(); state.upsert.mockReset(); });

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

  it("n'écrit rien en base quand la formule de l'abonnement Stripe est introuvable", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    state.authAdmin.mockResolvedValue({ data: { user: { email: "parent@example.com" } } });
    state.customersList.mockResolvedValue({ data: [{ id: "cus_1" }] });
    state.subscriptionsList.mockResolvedValue({ data: [{ id: "sub_1", metadata: {}, items: { data: [{ price: { unit_amount: 1999, metadata: {}, lookup_key: null } }] } }] });
    await expect(fetchParentSubscriptionDetails("auth-1")).resolves.toEqual({ subscription: null, invoices: [] });
    expect(state.upsert).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
