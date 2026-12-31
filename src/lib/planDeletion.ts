import { subscriberStatus, type SubscriptionRow } from "@/lib/subscriberStatus";

/** Abonnement non terminé : sa formule ne doit disparaître ni de la base ni de Stripe. */
export function isOngoing(sub: SubscriptionRow, now = Date.now()): boolean {
  const { access, state } = subscriberStatus(sub, undefined, now);
  return access || state === "impaye";
}
