import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));

import { currentPlanOf } from "@/lib/currentPlan";

const plans = [{ id: 1, name: "Découverte", price: 0 }, { id: 3, name: "Family", price: 20 }];
const now = Date.parse("2026-12-28T00:00:00Z");
const sub = { plan_id: "3", status: "active", stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1", current_period_end: "2026-11-11T00:00:00Z" };

describe("currentPlanOf (page Abonnement)", () => {
  it("abonnement échu, encore « active » en base : formule gratuite, avec la formule et la date de fin", () => {
    expect(currentPlanOf(sub, plans, now)).toMatchObject({ plan_id: "1", ended_at: sub.current_period_end, ended_plan_name: "Family", stripe_customer_id: "cus_1" });
  });
  it("résilié avant l'échéance : la date de fin n'est pas dans le futur", () => {
    const cancelled = { ...sub, status: "cancelled", current_period_end: "2027-02-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z" };
    expect(currentPlanOf(cancelled, plans, now).ended_at).toBe("2026-12-01T00:00:00Z");
  });
  it("garde l'abonnement à régler (past_due) et l'abonnement en cours", () => {
    expect(currentPlanOf({ ...sub, status: "past_due" }, plans, now).plan_id).toBe("3");
    expect(currentPlanOf({ ...sub, current_period_end: "2027-01-28T00:00:00Z" }, plans, now).plan_id).toBe("3");
  });
  it("sans abonnement : gratuit, sans date de fin", () => {
    expect(currentPlanOf(null, plans, now)).toMatchObject({ plan_id: "1", ended_at: null });
  });
});
