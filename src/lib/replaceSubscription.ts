import "server-only";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";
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

/** Arrête un abonnement chez Stripe. Toute erreur remonte (le laisser actif = continuer à prélever), sauf s'il n'y a plus rien à arrêter. */
export async function stopSubscription(subId: string) {
  try {
    await stripe.subscriptions.cancel(subId);
  } catch (e) {
    if (!(await isAlreadyGone(subId, e))) throw e;
  }
}

/** Impayé abandonné : arrêt immédiat, puis la facture en attente est annulée pour que Stripe ne la réclame plus. */
export async function stopUnpaidSubscription(subId: string) {
  await stopSubscription(subId);
  try {
    const { data } = await stripe.invoices.list({ subscription: subId, status: "open" });
    for (const invoice of data) await stripe.invoices.voidInvoice(invoice.id!);
  } catch (e) {
    if (!(await isAlreadyGone(subId, e))) throw e;
  }
}

async function isAlreadyGone(subId: string, error: unknown): Promise<boolean> {
  const { code, message } = error as { code?: string; message?: string };
  // Clé test face à un abonnement réel (ou l'inverse) : même code, mais l'abonnement existe toujours.
  if (code === "resource_missing") return !message?.includes("a similar object exists in");
  const sub = await stripe.subscriptions.retrieve(subId).catch(() => null);
  return sub?.status === "canceled";
}
