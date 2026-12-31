import { isSubscriptionLive } from "@/lib/subscriptionRule";

/** État d'un abonnement tel que l'admin le lit, et ce qu'il compte (payant, offert, essai). */

export type SubscriberState = "actif" | "essai" | "offert" | "resilie" | "echu" | "impaye" | "gratuit";

export const STATE_LABELS: Record<SubscriberState, string> = {
  actif: "Actif",
  essai: "Essai",
  offert: "Offert",
  resilie: "Résilié",
  echu: "Échu",
  impaye: "Impayé",
  gratuit: "Gratuit",
};

export interface SubscriptionRow {
  status: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  stripe_subscription_id: string | null;
  cancel_at_period_end: boolean | null;
  has_paid: boolean;
}

export interface PlanInfo {
  price: number | string;
  trial_days?: number | null;
}

export interface SubscriberStatus {
  state: SubscriberState;
  /** Donne accès à la formule aujourd'hui. */
  access: boolean;
  /** Ce que la ligne compte dans les totaux (null : aucun accès payant). */
  kind: "payant" | "offert" | "essai" | null;
}

const DAY = 86_400_000;
const UNPAID = ["past_due", "unpaid", "incomplete"];

/** Essai : rien encore payé et moins d'un mois (essai de la formule, semaine de parrainage comprise). */
function isTrial(sub: SubscriptionRow, plan: PlanInfo | undefined): boolean {
  if (sub.has_paid || !sub.current_period_start || !sub.current_period_end) return false;
  const limit = Math.max((plan?.trial_days ?? 0) + 1, 27);
  return Date.parse(sub.current_period_end) - Date.parse(sub.current_period_start) <= limit * DAY;
}

export function subscriberStatus(sub: SubscriptionRow, plan: PlanInfo | undefined, now = Date.now()): SubscriberStatus {
  const none = (state: SubscriberState): SubscriberStatus => ({ state, access: false, kind: null });
  if (UNPAID.includes(sub.status ?? "")) return none("impaye");
  if (sub.status === "cancelled" || sub.status === "canceled") return none("resilie");
  if (!isSubscriptionLive(sub, now)) return none("echu");
  if (plan && Number(plan.price) === 0) return { state: "gratuit", access: true, kind: null };

  const kind = !sub.stripe_subscription_id ? "offert" : isTrial(sub, plan) ? "essai" : "payant";
  const state = sub.cancel_at_period_end ? "resilie" : kind === "payant" ? "actif" : kind;
  return { state, access: true, kind };
}
