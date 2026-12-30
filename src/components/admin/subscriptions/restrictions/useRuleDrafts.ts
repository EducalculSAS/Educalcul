"use client";

import { useState } from "react";
import { rulesFromPlan, type PlanRules } from "@/lib/access/rules";
import { defaultRules, sameRules } from "@/lib/access/presets";
import { parsePlanFeatures } from "@/types/plans";
import { send } from "../shared";
import type { AdminPlan, Notify } from "../types";

/** Règles modifiées mais pas encore enregistrées, par formule (identifiant de plan). */
export function useRuleDrafts(plans: AdminPlan[], setPlans: (update: (list: AdminPlan[]) => AdminPlan[]) => void, notify: Notify) {
  const [drafts, setDrafts] = useState<Record<string, PlanRules>>({});
  const rulesOf = (plan: AdminPlan) => drafts[plan.id] ?? rulesFromPlan(plan);
  const set = (targets: AdminPlan[], change: (current: PlanRules) => PlanRules) =>
    setDrafts((d) => ({ ...d, ...Object.fromEntries(targets.map((p) => [p.id, change(d[p.id] ?? rulesFromPlan(p))])) }));
  const changed = plans.filter((p) => drafts[p.id] && !sameRules(drafts[p.id], rulesFromPlan(p)));

  const withRules = (ids: Set<string>, rulesFor: (p: AdminPlan) => Partial<PlanRules> | undefined) =>
    setPlans((list) => list.map((p) => (ids.has(p.id) ? { ...p, features: { ...parsePlanFeatures(p.features), rules: rulesFor(p) } } : p)));

  const save = async () => {
    // Une requête par jeu de règles identiques ; des règles égales aux valeurs par défaut sont effacées.
    const batches = new Map<string, { rules: Partial<PlanRules>; targets: AdminPlan[] }>();
    for (const plan of changed) {
      const next = drafts[plan.id];
      const rules = sameRules(next, defaultRules(plan)) ? {} : next;
      const batch = batches.get(JSON.stringify(rules)) ?? { rules, targets: [] as AdminPlan[] };
      batch.targets.push(plan);
      batches.set(JSON.stringify(rules), batch);
    }
    const pending = drafts;
    setDrafts({});
    let failed = false;
    await Promise.all(
      [...batches.values()].map(async ({ rules, targets }) => {
        const ids = new Set(targets.map((p) => p.id));
        const before = new Map(targets.map((p) => [p.id, parsePlanFeatures(p.features).rules]));
        withRules(ids, () => rules);
        const { error } = await send("/api/admin/plan-rules", "PUT", { planIds: targets.map((p) => Number(p.id)), rules });
        if (error === null) return;
        failed = true;
        withRules(ids, (p) => before.get(p.id));
        setDrafts((d) => ({ ...d, ...Object.fromEntries(targets.map((p) => [p.id, pending[p.id]])) }));
        notify("error", error);
      }),
    );
    if (!failed) notify("success", "Restrictions enregistrées");
  };

  return { rulesOf, set, changed, save, discard: () => setDrafts({}) };
}

export type RuleDrafts = ReturnType<typeof useRuleDrafts>;
