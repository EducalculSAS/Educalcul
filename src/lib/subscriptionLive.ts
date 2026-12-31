import { supabaseAdmin } from "@/lib/supabaseClient";
import { isSubscriptionLive, type LiveSubFields } from "@/lib/subscriptionRule";

export { blocksAccountDeletion, isSubscriptionLive, NO_PAID_PERIOD, type LiveSubFields } from "@/lib/subscriptionRule";

/** Ligne d'abonnement qui donne accès aujourd'hui pour ce compte, ou null. `cols` s'ajoute aux colonnes de contrôle. */
export async function getLiveSubscription<T extends Record<string, unknown> = { plan_id: string | null }>(
  authId: string,
  cols = "plan_id",
): Promise<(T & LiveSubFields) | null> {
  const { data } = await supabaseAdmin
    .from("subscriptions")
    .select(`${cols}, status, current_period_end, stripe_subscription_id`)
    .eq("user_id", authId)
    .eq("status", "active")
    .maybeSingle<T & LiveSubFields>();
  const row = data;
  return isSubscriptionLive(row) ? row : null;
}
