import { parsePlanFeatures, type PlanFeatureValues } from "@/types/plans";
import { rulesFromPlan, type PlanRules } from "@/lib/access/rules";
import { MAX_PERIOD_MONTHS, defaultPeriodLabel, monthsOfPeriod, periodIdForMonths, type BillingPeriod } from "@/lib/billingPeriods";
import type { AdminPlan } from "../types";
import type { PlanPayload } from "../usePlans";

export const CUSTOM_PERIOD = "__custom";

export interface PlanForm {
  name: string;
  description: string;
  price: string;
  billing_interval: string;
  custom_months: string;
  custom_label: string;
  trial_days: string;
  promo_description: string;
  is_active: boolean;
  sort_order: string;
  borders: string[];
  colors: string[];
}

export function planToForm(plan: AdminPlan | null, nextOrder: number): PlanForm {
  const f: PlanFeatureValues = parsePlanFeatures(plan?.features);
  return {
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    price: String(plan?.price ?? 0),
    billing_interval: plan?.billing_interval ?? "month",
    custom_months: "2",
    custom_label: "",
    trial_days: plan?.trial_days ? String(plan.trial_days) : "",
    promo_description: plan?.promo_description ?? "",
    is_active: plan?.is_active ?? true,
    sort_order: String(plan?.sort_order ?? nextOrder),
    borders: f.cosmetic_borders ?? [],
    colors: f.cosmetic_colors ?? [],
  };
}

/** La durée libre saisie, ou `null` si la formule garde une période existante. */
export function customPeriod(form: PlanForm): BillingPeriod | null | { error: string } {
  if (form.billing_interval !== CUSTOM_PERIOD) return null;
  const months = Math.round(Number(form.custom_months));
  if (!Number.isFinite(months) || months < 1 || months > MAX_PERIOD_MONTHS) return { error: `Durée libre : entre 1 et ${MAX_PERIOD_MONTHS} mois.` };
  const id = periodIdForMonths(months);
  return { id, label: form.custom_label.trim() || defaultPeriodLabel(id), months: monthsOfPeriod(id)! };
}

/** `startRules` : droits de départ d'une nouvelle formule (ceux d'une formule existante se règlent dans « Restrictions »). */
export function formToPayload(form: PlanForm, editing: AdminPlan | null, interval: string, startRules: PlanRules): PlanPayload {
  const previous = parsePlanFeatures(editing?.features);
  return {
    name: form.name.trim(),
    description: form.description,
    price: Number(form.price),
    billing_interval: interval,
    trial_days: Number(form.trial_days) || 0,
    promo_description: form.promo_description || null,
    is_active: form.is_active,
    sort_order: Number(form.sort_order) || 0,
    features: {
      ...previous,
      ...(editing ? {} : { rules: startRules }),
      cosmetic_borders: form.borders,
      cosmetic_colors: form.colors,
    },
  };
}

export const startRulesFrom = (source: AdminPlan) => rulesFromPlan(source);
