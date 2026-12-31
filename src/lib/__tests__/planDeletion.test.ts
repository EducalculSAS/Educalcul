import { describe, expect, it } from "vitest";
import { isOngoing } from "@/lib/planDeletion";

const now = Date.parse("2027-01-15T00:00:00Z");
const sub = (status: string, end: string) => ({
  status, current_period_start: null, current_period_end: end, stripe_subscription_id: "sub_1", cancel_at_period_end: false, has_paid: true,
});

describe("suppression d'une formule", () => {
  it("est bloquée par un impayé ou un abonnement encore en cours", () => {
    expect(isOngoing(sub("past_due", "2027-01-01T00:00:00Z"), now)).toBe(true);
    expect(isOngoing({ ...sub("active", "2027-02-01T00:00:00Z"), cancel_at_period_end: true }, now)).toBe(true);
  });
  it("ne l'est pas par un abonnement terminé", () => {
    expect(isOngoing(sub("canceled", "2027-02-01T00:00:00Z"), now)).toBe(false);
  });
});
