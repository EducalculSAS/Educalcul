import "server-only";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";

/** Abonnements Stripe jamais activés (premier paiement jamais abouti) : ils ne consomment pas l'essai. */
const NEVER_STARTED = ["incomplete", "incomplete_expired"];

/**
 * L'essai gratuit d'une formule (`subscription_plans.trial_days`) n'est accordé qu'UNE fois : à un compte qui n'a
 * jamais eu d'abonnement Stripe, essai compris. Les jours de parrainage ne sont pas concernés.
 * Un abonnement offert par un admin (sans identifiant Stripe) ne consomme pas l'essai.
 *
 * `stripeCustomerId` : le client Stripe du compte s'il est déjà connu (paiement). Sans lui, on prend celui de la ligne
 * `subscriptions`, ou on le cherche par la métadonnée `user_id` (un accès offert efface l'identifiant en base, voir
 * adminGrantSubscription.ts). Un compte sans aucune ligne n'a jamais rien souscrit : pas d'appel à Stripe.
 *
 * En cas de panne (base ou Stripe), on répond « éligible » : la base n'a montré aucune trace d'abonnement, et mieux
 * vaut offrir un essai de trop que bloquer le paiement ou prélever tout de suite un nouveau parent à qui l'on vient
 * d'annoncer un essai.
 */
export async function isTrialEligible(authId: string, stripeCustomerId?: string | null): Promise<boolean> {
  try {
    const { data: row, error } = await supabaseAdmin
      .from("subscriptions")
      .select("stripe_subscription_id, stripe_customer_id, has_paid")
      .eq("user_id", authId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (row?.stripe_subscription_id || row?.has_paid) return false;

    let customer = stripeCustomerId || row?.stripe_customer_id || null;
    if (!customer && row) {
      const found = await stripe.customers.search({ query: `metadata['user_id']:'${authId}'`, limit: 1 });
      customer = found.data[0]?.id ?? null;
    }
    if (!customer) return true;

    const subs = await stripe.subscriptions.list({ customer, status: "all", limit: 100 });
    return !subs.data.some((s) => !NEVER_STARTED.includes(s.status));
  } catch (err) {
    // Client absent de ce mode Stripe (test / production) : aucun historique, ce n'est pas une panne.
    if ((err as { code?: string } | null)?.code !== "resource_missing") {
      console.warn("[essai gratuit] vérification impossible, essai accordé :", err instanceof Error ? err.message : "erreur");
    }
    return true;
  }
}
