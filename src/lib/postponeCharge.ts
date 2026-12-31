import "server-only";
import type Stripe from "stripe";
import { stripe, legacyPeriodField } from "@/lib/stripe";

/**
 * Temps offert à un abonné Stripe : le prochain prélèvement est repoussé chez Stripe (sans prorata). Changer la date en
 * base ne suffit pas, elle est relue chez Stripe. Renvoie la nouvelle échéance, ou null si l'abonnement ne le permet pas.
 */
export async function postponeNextCharge(s: Stripe.Subscription, days: number): Promise<string | null> {
  if (s.status !== "active" && s.status !== "trialing") return null;
  const periodEnd = legacyPeriodField(s, "current_period_end") ?? s.items?.data?.[0]?.current_period_end;
  const from = s.status === "trialing" && s.trial_end ? s.trial_end : periodEnd;
  if (typeof from !== "number") return null;
  const end = from + days * 24 * 60 * 60;
  // Pour Stripe l'abonné redevient « à l'essai » : on le marque et on garde la période réellement payée (rétractation).
  const start = legacyPeriodField(s, "current_period_start") ?? s.items?.data?.[0]?.current_period_start;
  const metadata = s.status === "active" ? { free_time: "true", billed_start: String(start), billed_end: String(periodEnd) } : undefined;
  await stripe.subscriptions.update(s.id, { trial_end: end, proration_behavior: "none", ...(metadata ? { metadata } : {}) });
  return new Date(end * 1000).toISOString();
}
