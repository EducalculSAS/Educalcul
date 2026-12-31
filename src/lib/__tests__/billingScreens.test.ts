import { describe, expect, it, vi } from "vitest";
import { FakeDb } from "@/test/fakeDb";
import { getChildLimit } from "@/lib/childLimit";
import { isValidPeriodId } from "@/lib/billingPeriods";
import { blocksAccountDeletion, endDateLabel, freePlanWarning } from "@/lib/subscriptionRule";
import { codeBenefit, codeProblem } from "@/lib/referralCode";
import { endOfParisDay } from "@/lib/parisDate";
import { subscriberStatus } from "@/lib/subscriberStatus";

const db = new FakeDb();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: { from: (t: string) => db.from(t) } }));

const paid = { status: "active", stripe_subscription_id: "sub_1", current_period_end: "2030-01-01T00:00:00Z" };
const offered = { status: "active", stripe_subscription_id: null, current_period_end: "2030-01-01T00:00:00Z" };
const free = { status: "active", stripe_subscription_id: null, current_period_end: null };

describe("abonnement à l'écran", () => {
  it("seul un prélèvement à venir bloque la suppression du compte", () => {
    expect(blocksAccountDeletion(paid)).toBe(true);
    for (const s of [free, offered, { ...paid, cancel_at_period_end: true }, null]) expect(blocksAccountDeletion(s)).toBe(false);
  });

  it("l'échéance dit ce qui va vraiment se passer", () => {
    expect(endDateLabel(paid)?.card).toBe("Renouvellement le");
    expect(endDateLabel(offered)?.card).toBe("Accès offert jusqu'au");
    expect(endDateLabel({ ...paid, free_period: "essai" })?.card).toBe("Fin de l'essai, premier prélèvement le");
    expect(endDateLabel({ ...paid, cancel_at_period_end: true })?.card).toBe("Se termine le");
    expect(endDateLabel({ ...paid, status: "past_due" })).toBeNull();
    expect(endDateLabel(free)).toBeNull();
  });

  it("passer au gratuit prévient de ce qui est perdu", () => {
    expect(freePlanWarning(offered)).toContain("accès offert");
    expect(freePlanWarning({ ...paid, status: "past_due" })).toContain("tout de suite");
    expect(freePlanWarning(paid)).toContain("fin de la période");
    expect(freePlanWarning(free)).toBeNull();
  });
});

describe("codes", () => {
  const code = { discount_type: "percent", discount_value: 20, valid_until: null, max_uses: null, current_uses: 0, owner_user_id: null };

  it("un code promo donne une remise, un code de parrain une semaine", () => {
    expect(codeBenefit(code)).toEqual({ referral: false, percent: 20 });
    expect(codeBenefit({ ...code, owner_user_id: 4 })).toEqual({ referral: true, percent: 0 });
    expect(codeProblem({ ...code, max_uses: 1, current_uses: 1 })).not.toBeNull();
  });

  it("« expire le » comprend le jour entier à Paris, été comme hiver", () => {
    expect(endOfParisDay("2027-01-15")).toBe("2027-01-15T22:59:59.000Z");
    expect(endOfParisDay("2027-07-15")).toBe("2027-07-15T21:59:59.000Z");
  });
});

describe("état vu par l'admin", () => {
  it("un essai rallongé par le parrainage, rien payé, reste un essai", () => {
    const sub = {
      status: "active", has_paid: false, stripe_subscription_id: "sub_1", cancel_at_period_end: false,
      current_period_start: "2030-01-01T00:00:00Z", current_period_end: "2030-01-15T00:00:00Z",
    };
    expect(subscriberStatus(sub, { price: 9, trial_days: 7 }, Date.parse("2030-01-02")).kind).toBe("essai");
  });
});

describe("formules et droits", () => {
  it("pas de paiement unique : le paiement est toujours un abonnement", () => {
    expect(isValidPeriodId("one_time")).toBe(false);
  });

  it("abonnement résilié : le parent garde l'enfant de la formule Découverte", async () => {
    db.rows("users").push({ id: 1, auth_id: "p", role: "parent" });
    db.rows("subscription_plans").push({ id: 1, name: "Découverte", price: 0, is_active: true, features: {} });
    db.rows("subscriptions").push({ id: 1, user_id: "p", plan_id: "9", status: "cancelled", stripe_subscription_id: "sub_1" });
    expect(await getChildLimit({ id: 1, authId: "p" })).toMatchObject({ max: 1, canAdd: true });
  });
});
