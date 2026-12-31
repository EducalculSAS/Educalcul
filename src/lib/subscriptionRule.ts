/**
 * Seule définition de « cet abonnement donne accès aujourd'hui ».
 *
 * Statut « active » ET période non échue. Avant, seul le statut comptait : un
 * abonnement offert (sans Stripe) n'avait donc jamais de fin. Un abonnement
 * facturé garde 7 jours de grâce, le temps que le webhook Stripe de
 * renouvellement arrive (sinon un retard de quelques minutes couperait l'accès).
 */
const STRIPE_GRACE_MS = 7 * 24 * 3600 * 1000;

export interface LiveSubFields {
  status?: string | null;
  current_period_end?: string | null;
  stripe_subscription_id?: string | null;
}

/** Passage à la formule gratuite : l'échéance et le lien Stripe d'un ancien abonnement la feraient juger échue. */
export const NO_PAID_PERIOD = { current_period_end: null, stripe_subscription_id: null, cancel_at_period_end: false };

export function isSubscriptionLive(sub: LiveSubFields | null | undefined, now = Date.now()): boolean {
  if (!sub || sub.status !== "active") return false;
  if (!sub.current_period_end) return true;
  const end = new Date(sub.current_period_end).getTime();
  if (!Number.isFinite(end)) return true;
  return end + (sub.stripe_subscription_id ? STRIPE_GRACE_MS : 0) > now;
}

/** Abonné payant (jamais purgé pour inactivité) : la ligne gratuite est « active » elle aussi, sans lien Stripe. */
export function isPayingSubscriber(sub: { plan_id?: string | number | null; stripe_subscription_id?: string | null } | null, freePlanIds: Set<string>): boolean {
  return !!sub && (!!sub.stripe_subscription_id || !freePlanIds.has(String(sub.plan_id)));
}
