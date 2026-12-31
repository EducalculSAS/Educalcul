import "server-only";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { hasRunningStripeSubscription } from "@/lib/adminGrantSubscription";
import { postponeNextCharge } from "@/lib/postponeCharge";
import { mustSucceed } from "@/lib/mustSucceed";
import { errMessage } from "@/lib/safeError";

/** « Durée gratuite » de l'admin : ajoute (ou retire) des jours à l'abonnement du compte. */
export async function addFreeTime(authId: string, days: number): Promise<{ ok: true; end: string } | { ok: false; error: string }> {
  const { data: sub } = await mustSucceed(supabaseAdmin
    .from("subscriptions")
    .select("status, stripe_subscription_id, current_period_end")
    .eq("user_id", authId)
    .maybeSingle());
  if (!sub) return { ok: false, error: "Aucun abonnement sur ce compte" };

  let end: string;
  if (hasRunningStripeSubscription(sub)) {
    // Raccourcir avancerait un prélèvement chez le client.
    if (days < 0) return { ok: false, error: "Abonnement Stripe en cours : on peut ajouter des jours, pas en retirer." };
    try {
      const next = await postponeNextCharge(await stripe.subscriptions.retrieve(sub.stripe_subscription_id!), days);
      if (!next) return { ok: false, error: "Stripe ne permet pas d'offrir du temps à cet abonnement (impayé ou terminé)." };
      end = next;
    } catch (e) {
      return { ok: false, error: `Stripe a refusé : ${errMessage(e)}` };
    }
  } else {
    const current = sub.current_period_end ? new Date(sub.current_period_end).getTime() : 0;
    end = new Date(Math.max(current, Date.now()) + days * 24 * 60 * 60 * 1000).toISOString();
  }

  const { error } = await supabaseAdmin.from("subscriptions").update({ current_period_end: end, updated_at: new Date().toISOString() }).eq("user_id", authId);
  if (error) {
    // Côté Stripe c'est déjà fait (le webhook recopiera la date) : une erreur ferait recliquer et offrir deux fois.
    if (!hasRunningStripeSubscription(sub)) return { ok: false, error: error.message };
    console.error("[admin/free-time] date non recopiée", error.message);
  }
  return { ok: true, end };
}
