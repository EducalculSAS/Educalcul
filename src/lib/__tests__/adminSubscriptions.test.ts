import { describe, expect, it } from "vitest";
import { describeRules } from "@/lib/access/describe";
import { PRESETS, applyPreset, defaultRules, sameRules } from "@/lib/access/presets";
import { FREE_RULES, validateRules } from "@/lib/access/rules";
import { subscriberStatus, type SubscriptionRow } from "@/lib/subscriberStatus";
import { countRows, filterRows, toCsv, toRows } from "@/components/admin/subscriptions/subscribers/subscriberList";

const NOW = Date.parse("2026-06-15T12:00:00Z");
const sub = (over: Partial<SubscriptionRow> = {}): SubscriptionRow => ({
  status: "active", current_period_start: "2026-06-01T00:00:00Z", current_period_end: "2026-07-01T00:00:00Z",
  stripe_subscription_id: "sub_1", cancel_at_period_end: false, has_paid: true, ...over,
});
const plan = { price: 10, trial_days: 7 };

describe("états des abonnements", () => {
  const state = (over: Partial<SubscriptionRow>, p = plan) => subscriberStatus(sub(over), p, NOW);

  it("distingue payant, offert, essai", () => {
    expect(state({})).toEqual({ state: "actif", access: true, kind: "payant" });
    expect(state({ stripe_subscription_id: null, has_paid: false })).toEqual({ state: "offert", access: true, kind: "offert" });
    expect(state({ has_paid: false, current_period_end: "2026-06-08T00:00:00Z" }, plan).state).toBe("echu");
    expect(state({ has_paid: false, current_period_start: "2026-06-14T00:00:00Z", current_period_end: "2026-06-21T00:00:00Z" }).kind).toBe("essai");
    // Abonnement facturé par l'admin, pas encore renouvelé : une période d'un mois n'est pas un essai.
    expect(state({ has_paid: false }).kind).toBe("payant");
  });

  it("résilié, échu, impayé, gratuit", () => {
    expect(state({ cancel_at_period_end: true })).toEqual({ state: "resilie", access: true, kind: "payant" });
    expect(state({ status: "cancelled" }).access).toBe(false);
    expect(state({ stripe_subscription_id: null, current_period_end: "2026-06-01T00:00:00Z" }).state).toBe("echu");
    expect(state({ status: "past_due" }).state).toBe("impaye");
    expect(state({}, { price: 0, trial_days: 0 })).toEqual({ state: "gratuit", access: true, kind: null });
  });
});

describe("liste des abonnés", () => {
  const base = { created_at: "2026-01-01", children: 1 };
  const rows = toRows(
    [
      { ...base, ...sub({ current_period_end: null }), id: 1, plan_id: "2", user: { id: 1, first_name: "Éva", last_name: "A", email: "eva@x.fr", role: "parent" } },
      { ...base, ...sub({ current_period_end: null, stripe_subscription_id: null }), id: 2, plan_id: "2", user: { id: 2, first_name: "=Bob", last_name: null, email: "b@x.fr", role: "parent" } },
    ],
    [{ id: "2", name: "Solo", price: 10, trial_days: 7, description: null, billing_interval: "month", promo_description: null, features: {}, is_active: true, sort_order: 1 }],
  );

  it("compte payants et offerts séparément, cherche sans accents", () => {
    expect(countRows(rows)).toEqual({ payant: 1, essai: 0, offert: 1 });
    expect(filterRows(rows, { query: "eva", state: "tous", planIds: [] }, "name").map((r) => r.id)).toEqual([1]);
    expect(filterRows(rows, { query: "", state: "offert", planIds: ["2"] }, "name").map((r) => r.id)).toEqual([2]);
  });

  it("neutralise les formules de tableur à l'export", () => {
    expect(toCsv(rows)).toContain(`"'=Bob"`);
  });
});

describe("préréglages et résumé", () => {
  it("tous les préréglages sont acceptés par le serveur et gardent le nombre d'enfants", () => {
    for (const p of PRESETS) {
      expect(validateRules(p.rules)).toHaveProperty("rules");
      expect(applyPreset(p.rules, { ...FREE_RULES, max_children: 5 }).max_children).toBe(5);
    }
  });

  it("remise à zéro : ignore les réglages enregistrés", () => {
    expect(sameRules(defaultRules({ price: 0, features: { rules: { exams: true } } }), FREE_RULES)).toBe(true);
  });

  it("dit en français ce que voit un élève", () => {
    const text = describeRules(FREE_RULES).join(" ");
    expect(text).toContain("le 1er cours de chaque chapitre, première leçon seulement");
    expect(text).toContain("Les 2 premiers exercices de chaque cours ouvert.");
    expect(text).toContain("Pas de sujets d'examen.");
  });
});
