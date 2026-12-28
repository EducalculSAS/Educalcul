import { supabaseAdmin } from "@/lib/supabaseClient";
import { isSubscriptionLive } from "@/lib/subscriptionLive";

/**
 * État du compte (identifié par son auth_id) d'après `subscriptions`. « ok » : abonnement actif, ou jamais d'abonnement
 * (formule gratuite créée par /api/auth/create-account ; un paiement crée toujours la ligne via le webhook Stripe).
 * « past_due » : paiement à régler. « ended » : abonnement résilié ou expiré.
 * Même logique que subscription-status/route.ts, à garder synchronisée.
 */
export async function subscriptionState(authId: string): Promise<"ok" | "past_due" | "ended"> {
  const { data: subs } = await supabaseAdmin
    .from("subscriptions")
    .select("status, current_period_end, stripe_subscription_id")
    .eq("user_id", authId);
  if (!subs?.length || subs.some((sub) => isSubscriptionLive(sub))) return "ok";
  return subs.some((sub) => sub.status === "past_due") ? "past_due" : "ended";
}

export async function hasActiveSubscription(authId: string): Promise<boolean> {
  return (await subscriptionState(authId)) === "ok";
}
