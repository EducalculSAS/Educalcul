import "server-only";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { errMessage } from "@/lib/safeError";
import { mustSucceed } from "@/lib/mustSucceed";

/**
 * Un seul abonnement Stripe par compte : l'ancien est arrêté avant d'écrire le nouveau. À appeler par TOUT ce qui
 * écrit la ligne après un paiement : si l'un l'écrase sans le faire, l'ancien continue d'être prélevé.
 */
export async function cancelPreviousSubscription(userId: string, newSubId: string | null) {
  const { data } = await mustSucceed(supabaseAdmin.from("subscriptions").select("stripe_subscription_id").eq("user_id", userId).maybeSingle());
  const oldSubId = data?.stripe_subscription_id;
  if (oldSubId && oldSubId !== newSubId) await stopSubscription(oldSubId);
}

export async function stopSubscription(oldSubId: string) {
  try {
    await stripe.subscriptions.cancel(oldSubId);
  } catch (e: unknown) {
    console.warn("Could not cancel previous subscription:", errMessage(e));
  }
}
