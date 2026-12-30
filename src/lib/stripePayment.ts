import "server-only";
import type Stripe from "stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { mustSucceed } from "@/lib/mustSucceed";
import { paymentSucceededEmail } from "@/lib/emailTemplates";
import { notify } from "@/lib/notify";
import { grantReferrerFreeWeek } from "@/lib/referral";
import { frDate, getSubscriber, mail } from "@/lib/stripeSubscriber";

/**
 * Premier vrai paiement d'un compte. Le passage has_paid false → true se fait en une seule mise à jour
 * conditionnelle : quel que soit l'ordre ou le nombre des événements, un seul appel récompense le parrain.
 * En cas d'échec, les marques sont retirées pour que le rejeu de Stripe recommence.
 */
async function markFirstPayment(subId: string) {
  const { data: claimed } = await mustSucceed(supabaseAdmin
    .from("subscriptions")
    .update({ has_paid: true })
    .eq("stripe_subscription_id", subId)
    .eq("has_paid", false)
    .select("id, user_id"));
  const row = claimed?.[0];
  if (!row) return;
  try {
    await rewardSponsor(row);
  } catch (e) {
    await supabaseAdmin.from("subscriptions").update({ has_paid: false }).eq("id", row.id);
    throw e;
  }
}

async function rewardSponsor(row: { id: number; user_id: string }) {
  const { data: profile } = await mustSucceed(supabaseAdmin.from("users").select("id").eq("auth_id", row.user_id).maybeSingle());
  if (!profile) return;
  const { data: pendingUse } = await mustSucceed(supabaseAdmin
    .from("referral_uses")
    .select("id, referral_code_id")
    .eq("used_by_user_id", profile.id)
    .eq("confirmed_paid", false)
    .limit(1)
    .maybeSingle());
  if (!pendingUse) return;
  const { data: code } = await mustSucceed(supabaseAdmin.from("referral_codes").select("owner_user_id").eq("id", pendingUse.referral_code_id).maybeSingle());
  await mustSucceed(supabaseAdmin.from("referral_uses").update({ confirmed_paid: true, subscription_id: row.id }).eq("id", pendingUse.id));
  if (!code?.owner_user_id) return;
  try {
    await grantReferrerFreeWeek(code.owner_user_id);
  } catch (e) {
    await supabaseAdmin.from("referral_uses").update({ confirmed_paid: false }).eq("id", pendingUse.id);
    throw e;
  }
}

/** Un montant a été prélevé : premier paiement, e-mail de facture et notification (rien pour un essai à 0 €). */
export async function recordPayment(invoice: Stripe.Invoice, subId: string | null | undefined) {
  if (!((invoice.amount_paid || 0) > 0)) return;
  if (subId) await markFirstPayment(subId);

  const user = await getSubscriber("stripe_customer_id", invoice.customer as string);
  if (!user || !invoice.hosted_invoice_url) return;
  const amount = `${(invoice.amount_paid / 100).toFixed(2).replace(".", ",")} €`;
  const nextDate = frDate(invoice.lines?.data?.[0]?.period?.end);
  await mail(user, paymentSucceededEmail(user.firstName, amount, user.planName, nextDate, invoice.hosted_invoice_url));
  await notify({ userId: user.authId, type: "payment", title: "Paiement confirmé", body: `${amount} encaissés`, link: "/parent/subscription" });
}
