import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatRecurringAmount } from "@/lib/billingPeriods";

const state = vi.hoisted(() => ({ row: null as unknown, list: vi.fn(), search: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq"]) chain[m] = () => chain;
  chain.maybeSingle = async () => ({ data: state.row, error: null });
  return { supabaseAdmin: { from: () => chain } };
});
vi.mock("@/lib/stripe", () => ({ stripe: { subscriptions: { list: state.list }, customers: { search: state.search } } }));

import { isTrialEligible } from "@/lib/trialEligibility";

const gift = { stripe_subscription_id: null, stripe_customer_id: null, has_paid: false };

describe("isTrialEligible : un seul essai gratuit par compte", () => {
  beforeEach(() => {
    state.row = null;
    state.list.mockReset().mockResolvedValue({ data: [] });
    state.search.mockReset().mockResolvedValue({ data: [] });
  });

  it("nouvel inscrit : éligible, sans appel à Stripe", async () => {
    await expect(isTrialEligible("a")).resolves.toBe(true);
    expect(state.list).not.toHaveBeenCalled();
    expect(state.search).not.toHaveBeenCalled();
  });

  it("abonnement Stripe ou paiement déjà enregistré : plus d'essai", async () => {
    state.row = { ...gift, stripe_subscription_id: "sub_1" };
    await expect(isTrialEligible("a")).resolves.toBe(false);
    state.row = { ...gift, has_paid: true };
    await expect(isTrialEligible("a")).resolves.toBe(false);
  });

  it("abonnement offert par un admin : l'essai reste disponible", async () => {
    state.row = gift;
    await expect(isTrialEligible("a")).resolves.toBe(true);
  });

  it("ancien abonnement retrouvé chez Stripe : plus d'essai", async () => {
    state.row = gift;
    state.search.mockResolvedValue({ data: [{ id: "cus_1" }] });
    state.list.mockResolvedValue({ data: [{ status: "canceled" }] });
    await expect(isTrialEligible("a")).resolves.toBe(false);
  });

  it("paiement jamais abouti : ne consomme pas l'essai", async () => {
    state.list.mockResolvedValue({ data: [{ status: "incomplete" }, { status: "incomplete_expired" }] });
    await expect(isTrialEligible("a", "cus_1")).resolves.toBe(true);
  });

  it("Stripe en panne : le paiement n'est pas bloqué", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    state.list.mockRejectedValue(new Error("ECONNREFUSED"));
    await expect(isTrialEligible("a", "cus_1")).resolves.toBe(true);
    warn.mockRestore();
  });
});

describe("formatRecurringAmount : montant des e-mails d'essai", () => {
  it.each([
    ["month", 1, "mois"], ["month", 2, "2 mois"], ["month", 3, "trimestre"],
    ["month", 6, "semestre"], ["month", 12, "an"], ["year", 1, "an"],
  ])("%s x %i", (interval, interval_count, unit) => {
    expect(formatRecurringAmount(2990, { interval, interval_count })).toBe(`29,90 € / ${unit}`);
  });
});
