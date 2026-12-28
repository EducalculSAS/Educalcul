import type Stripe from "stripe";
import { stripe, subscriptionIsEntitled, subscriptionPeriodEnd, subscriptionPeriodStart } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { reconcileCosmeticsForFamily } from "@/lib/cosmeticEntitlements";

/** Ce que la base retient d'un abonnement Stripe : une seule règle pour le webhook et les relectures. */
export function subscriptionFields(sub: Stripe.Subscription) {
  const canceled = sub.status === "canceled";
  // Résilié tout de suite : Stripe garde la fin de période prévue, la vraie fin est `ended_at`.
  const end = canceled && sub.ended_at ? new Date(sub.ended_at * 1000).toISOString() : subscriptionPeriodEnd(sub);
  const start = subscriptionPeriodStart(sub);
  return {
    // Un essai en cours donne accès : partout dans l'app, seul « active » est reconnu.
    status: subscriptionIsEntitled(sub) ? "active" : canceled ? "cancelled" : sub.status,
    cancel_at_period_end: !!sub.cancel_at_period_end || !!sub.cancel_at,
    updated_at: new Date().toISOString(),
    ...(start ? { current_period_start: start } : {}),
    ...(end ? { current_period_end: end } : {}),
  };
}

/**
 * Filet de sécurité si le webhook Stripe n'est pas arrivé : relit chez Stripe les abonnements dont la période est échue
 * (tous, ou celui d'un parent) et met la base à jour. Ne crée jamais rien chez Stripe. Renvoie le nombre de lignes écrites.
 */
export async function syncEndedSubscriptions(authId?: string): Promise<number> {
  let query = supabaseAdmin
    .from("subscriptions")
    .select("user_id, stripe_subscription_id")
    .in("status", ["active", "past_due", "trialing"])
    .lt("current_period_end", new Date().toISOString());
  if (authId) query = query.eq("user_id", authId);
  const { data } = await query.limit(200);

  let updated = 0;
  for (const { user_id, stripe_subscription_id: id } of data ?? []) {
    if (!id) continue;
    let fields: Partial<ReturnType<typeof subscriptionFields>>;
    try {
      fields = subscriptionFields(await stripe.subscriptions.retrieve(id, {}, { timeout: 3000, maxNetworkRetries: 0 }));
    } catch (err) {
      // Introuvable chez Stripe : terminé. Toute autre erreur (panne, réseau) : on ne change rien.
      // Clé test face à un abonnement réel (ou l'inverse) : Stripe répond aussi resource_missing, la clé est à corriger.
      const { code, message } = err as { code?: string; message: string };
      if (code !== "resource_missing" || message.includes("a similar object exists in")) {
        console.error("[stripe-sync] abonnement non relu :", message);
        continue;
      }
      fields = { status: "cancelled", updated_at: new Date().toISOString() };
    }
    const { error } = await supabaseAdmin.from("subscriptions").update(fields).eq("stripe_subscription_id", id);
    if (error) {
      console.error("[stripe-sync] écriture refusée :", error.message);
      continue;
    }
    updated++;
    await reconcileCosmeticsForFamily(user_id).catch((e) => console.error("[stripe-sync] cosmétiques non mis à jour", (e as Error).message));
  }
  return updated;
}
