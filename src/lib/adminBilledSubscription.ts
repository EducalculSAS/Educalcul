import "server-only";
import { stripe, subscriptionPeriodEnd } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { findStripeCustomer } from "@/lib/stripeCustomer";
import { ensurePlanPrice } from "@/lib/stripeCatalog";
import { stopSubscription } from "@/lib/replaceSubscription";
import { recordPayment } from "@/lib/stripePayment";
import { periodDays } from "@/lib/billingPeriods";
import { mustSucceed } from "@/lib/mustSucceed";
import { errMessage } from "@/lib/safeError";

/**
 * Formule « facturée » posée par un admin sur le client Stripe existant. Le nouvel abonnement est créé et payé AVANT
 * d'arrêter l'ancien : en cas d'échec, rien ne change.
 */
export async function setBilledSubscription({ authId, email, planId }: { authId: string; email?: string | null; planId: number | string }):
  Promise<{ ok: true; planName: string; stripeLinked: boolean } | { ok: false; error: string }> {
  const [{ data: plan }, { data: current }] = await Promise.all([
    mustSucceed(supabaseAdmin.from("subscription_plans").select("id, name, description, price, billing_interval").eq("id", planId).maybeSingle()),
    mustSucceed(supabaseAdmin.from("subscriptions").select("stripe_subscription_id, stripe_customer_id").eq("user_id", authId).maybeSingle()),
  ]);
  if (!plan) return { ok: false, error: "Plan introuvable" };

  // Client Stripe : celui déjà connu, sinon par e-mail.
  let customerId = (await findStripeCustomer(authId, current?.stripe_customer_id)).customer?.id ?? null;
  if (!customerId && email) {
    try {
      customerId = (await stripe.customers.list({ email, limit: 1 })).data[0]?.id ?? null;
    } catch (e) {
      console.warn("Could not look up Stripe customer:", errMessage(e));
    }
  }

  const oldSubId = current?.stripe_subscription_id ?? null;
  let newSubId: string | null = null;
  let periodEnd: string | null = null;
  let firstInvoice: string | null = null;
  if (Number(plan.price) > 0) {
    if (!customerId) return { ok: false, error: "Aucun client Stripe trouvé pour cet utilisateur : impossible de créer un abonnement payant réel." };
    try {
      // La page de paiement enregistre la carte sur l'abonnement, pas sur le client.
      const old = oldSubId ? await stripe.subscriptions.retrieve(oldSubId).catch(() => null) : null;
      const card = old?.default_payment_method;
      const { priceId } = await ensurePlanPrice(plan);
      const created = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: priceId }],
        metadata: { userId: authId, planId: String(planId) },
        payment_behavior: "error_if_incomplete",
        ...(card ? { default_payment_method: typeof card === "string" ? card : card.id } : {}),
      });
      newSubId = created.id;
      const invoice = created.latest_invoice;
      firstInvoice = typeof invoice === "string" ? invoice : invoice?.id ?? null;
      periodEnd = subscriptionPeriodEnd(created);
    } catch (e) {
      console.error("Could not create new Stripe subscription:", errMessage(e));
      return { ok: false, error: `Impossible de créer l'abonnement Stripe : ${errMessage(e)}. Le plan n'a pas été modifié.` };
    }
  }

  // L'ancien est arrêté avant d'écraser son identifiant ; s'il résiste, on revient en arrière.
  const rollback = async () => { if (newSubId) await stopSubscription(newSubId).catch((e) => console.error("Abonnement à arrêter à la main :", newSubId, errMessage(e))); };
  try {
    if (oldSubId) await stopSubscription(oldSubId);
  } catch (e) {
    await rollback();
    return { ok: false, error: `L'ancien abonnement n'a pas pu être arrêté chez Stripe : ${errMessage(e)}. Le plan n'a pas été modifié.${newSubId ? " Vérifiez dans Stripe s'il faut rembourser le prélèvement." : ""}` };
  }

  const { error } = await supabaseAdmin.from("subscriptions").upsert({
    user_id: authId,
    plan_id: String(planId),
    status: "active",
    stripe_subscription_id: newSubId,
    stripe_customer_id: customerId,
    cancel_at_period_end: false,
    current_period_start: new Date().toISOString(),
    current_period_end: periodEnd || new Date(Date.now() + periodDays(plan.billing_interval) * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) {
    await rollback();
    return { ok: false, error: `Base non mise à jour : ${error.message}.${newSubId ? " Vérifiez dans Stripe s'il faut rembourser le prélèvement." : ""}` };
  }
  // Pas de page de paiement ici, et le webhook ignore la première facture : e-mail, facture et has_paid posés maintenant.
  if (firstInvoice) {
    try {
      await recordPayment(await stripe.invoices.retrieve(firstInvoice), newSubId);
    } catch (e) {
      console.error("Premier paiement non enregistré :", newSubId, errMessage(e));
    }
  }
  return { ok: true, planName: plan.name, stripeLinked: !!newSubId };
}
