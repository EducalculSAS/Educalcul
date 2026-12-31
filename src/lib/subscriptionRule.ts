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

/** Ligne `subscriptions` telle que les écrans la lisent. */
export interface ShownSub extends LiveSubFields {
  cancel_at_period_end?: boolean | null;
  /** Jours gratuits en cours chez Stripe : essai de la formule, ou temps offert à un abonné. */
  free_period?: "essai" | "offert" | null;
}

/** Seul un prélèvement Stripe encore à venir oblige à résilier avant de supprimer le compte. */
export const blocksAccountDeletion = (sub: ShownSub | null | undefined) => !!sub?.stripe_subscription_id && !sub.cancel_at_period_end;

/** Libellé de l'échéance (page Abonnement et calendrier), null quand il n'y a rien à annoncer. */
export function endDateLabel(sub: ShownSub): { card: string; event: string } | null {
  if (!sub.current_period_end || sub.status === "past_due") return null;
  if (!sub.stripe_subscription_id) return { card: "Accès offert jusqu'au", event: "Fin de l'accès offert" };
  if (sub.cancel_at_period_end) return { card: "Se termine le", event: "Fin de l'abonnement" };
  if (sub.free_period === "essai") return { card: "Fin de l'essai, premier prélèvement le", event: "Fin de l'essai gratuit" };
  if (sub.free_period === "offert") return { card: "Prochain prélèvement le", event: "Fin de la période offerte" };
  return { card: "Renouvellement le", event: "Renouvellement de l'abonnement" };
}

/** Accès offert par l'équipe (sans Stripe, avec une date de fin) : le remplacer le fait perdre. */
export const isOfferedAccess = (sub: ShownSub | null | undefined) => !!sub && !sub.stripe_subscription_id && !!sub.current_period_end;

/** Ce qu'on demande de confirmer avant de passer à la formule gratuite ; null s'il n'y a rien à perdre. */
export function freePlanWarning(sub: ShownSub | null | undefined): string | null {
  if (isOfferedAccess(sub)) return "Votre accès offert s'arrête immédiatement et ne pourra pas être rétabli. Vous passez à la formule gratuite.";
  if (!sub?.stripe_subscription_id) return null;
  if (sub.status === "past_due") return "Votre abonnement est arrêté tout de suite, la facture en attente est annulée et vous passez à la formule gratuite.";
  if (sub.status !== "active" && sub.status !== "trialing") return null;
  return "Votre formule actuelle reste active jusqu'à la fin de la période déjà payée, puis vous passez à la formule gratuite. Aucun nouveau prélèvement n'aura lieu.";
}
