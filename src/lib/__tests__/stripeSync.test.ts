import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";

const db = new FakeDb();
const retrieve = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t) } }));
vi.mock("@/lib/cosmeticEntitlements", () => ({ reconcileCosmeticsForFamily: async () => {} }));
vi.mock("@/lib/stripe", () => ({
  stripe: { subscriptions: { retrieve } },
  subscriptionIsEntitled: (s: { status: string }) => s.status === "active" || s.status === "trialing",
  subscriptionPeriodEnd: (s: { current_period_end?: number }) => (s.current_period_end ? new Date(s.current_period_end * 1000).toISOString() : null),
  subscriptionPeriodStart: (s: { current_period_start?: number }) => (s.current_period_start ? new Date(s.current_period_start * 1000).toISOString() : null),
}));

import { syncEndedSubscriptions } from "@/lib/stripeSync";

const PAST = "2020-01-01T00:00:00.000Z";
const NEXT = 4102444800; // 2100-01-01
const row = () => db.rows("subscriptions")[0];

beforeEach(() => {
  retrieve.mockReset();
  db.tables = { subscriptions: [{ user_id: "p-1", stripe_subscription_id: "sub_1", status: "active", current_period_end: PAST }] };
});

describe("syncEndedSubscriptions", () => {
  it("renouvelé chez Stripe : début et fin de période avancent, toujours actif", async () => {
    retrieve.mockResolvedValue({ status: "active", current_period_start: 4094668800, current_period_end: NEXT });
    expect(await syncEndedSubscriptions("p-1")).toBe(1);
    expect(row()).toMatchObject({ status: "active", current_period_start: "2099-10-03T00:00:00.000Z", current_period_end: "2100-01-01T00:00:00.000Z" });
  });

  it("annulé : « cancelled » à la date de fin réelle", async () => {
    retrieve.mockResolvedValue({ status: "canceled", ended_at: 1600000000, current_period_end: NEXT });
    await syncEndedSubscriptions();
    expect(row()).toMatchObject({ status: "cancelled", current_period_end: new Date(1600000000e3).toISOString() });
  });

  it("introuvable chez Stripe : « cancelled »", async () => {
    retrieve.mockRejectedValue(Object.assign(new Error("No such subscription"), { code: "resource_missing" }));
    await syncEndedSubscriptions();
    expect(row().status).toBe("cancelled");
  });

  it("clé Stripe d'un autre mode (test / réel) : rien ne change", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const message = "No such subscription: 'sub_1'; a similar object exists in live mode, but a test mode key was used to make this request.";
    retrieve.mockRejectedValue(Object.assign(new Error(message), { code: "resource_missing" }));
    expect(await syncEndedSubscriptions()).toBe(0);
    expect(row().status).toBe("active");
  });

  it("panne de Stripe : rien ne change", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    retrieve.mockRejectedValue(new Error("ECONNRESET"));
    expect(await syncEndedSubscriptions()).toBe(0);
    expect(row()).toMatchObject({ status: "active", current_period_end: PAST });
  });

  it("période en cours : Stripe n'est pas appelé", async () => {
    row().current_period_end = "2100-01-01T00:00:00.000Z";
    await syncEndedSubscriptions("p-1");
    expect(retrieve).not.toHaveBeenCalled();
  });
});
