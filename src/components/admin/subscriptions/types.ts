import type { PlanFeatureValues } from "@/types/plans";

export interface AdminPlan {
  id: string;
  name: string;
  description: string | null;
  price: number;
  billing_interval: string;
  trial_days: number | null;
  promo_description: string | null;
  features: PlanFeatureValues | string | null;
  is_active: boolean;
  sort_order: number;
}

export interface ReferralCode {
  id: string;
  code: string;
  owner?: { first_name: string; last_name: string; email: string } | null;
  discount_type: "percent" | "fixed" | "free_months";
  discount_value: number;
  max_uses: number | null;
  current_uses: number;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
  description: string | null;
  referral_uses: { id: number | string }[];
  created_at: string;
}

export type Notify = (type: "success" | "error", text: string) => void;

/** Les plans dans l'ordre d'affichage : ordre enregistré, puis identifiant (jamais d'égalité). */
export const sortPlans = <T extends { sort_order: number; id: string | number }>(list: T[]) =>
  [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || Number(a.id) - Number(b.id));
