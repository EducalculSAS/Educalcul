import "server-only";
import { stripe } from "@/lib/stripe";
import { postponeNextCharge } from "@/lib/postponeCharge";
import { mustSucceed } from "@/lib/mustSucceed";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { notify } from "@/lib/notify";
import { REFERRAL_BONUS_DAYS, REFERRER_BONUS_DAYS } from "@/lib/referralBonus";

/**
 * Parrainage (codes personnels des parents) :
 * - le filleul reçoit une semaine gratuite en plus de l'essai de sa formule (son premier prélèvement arrive 7 jours
 *   plus tard) ;
 * - le parrain reçoit une semaine gratuite quand son filleul paie pour la première fois.
 * Des semaines plutôt qu'un pourcentage : « 2 semaines gratuites » (essai + parrainage) se comprend tout de suite et
 * ne touche pas au prix affiché, ce qui convertit mieux qu'une petite remise répétée sur chaque échéance.
 * Les codes promotionnels sans propriétaire (créés par l'admin) gardent leur remise en pourcentage.
 */
export { REFERRAL_BONUS_DAYS, REFERRER_BONUS_DAYS };

/**
 * Semaine offerte au parrain. Abonnement Stripe en cours : la prochaine échéance est repoussée de 7 jours (période
 * gratuite ajoutée, sans prorata). Sinon, les jours sont mis de côté et s'ajoutent à l'essai de son prochain abonnement.
 */
export async function grantReferrerFreeWeek(referrerUserId: number): Promise<void> {
  const { data: referrer } = await mustSucceed(supabaseAdmin
    .from("users")
    .select("id, auth_id, referral_free_days")
    .eq("id", referrerUserId)
    .maybeSingle());
  if (!referrer?.auth_id) return;

  let applied = false;
  const { data: sub } = await mustSucceed(supabaseAdmin
    .from("subscriptions")
    .select("stripe_subscription_id, status")
    .eq("user_id", referrer.auth_id)
    .maybeSingle());
  if (sub?.stripe_subscription_id && sub.status === "active") {
    try {
      const s = await stripe.subscriptions.retrieve(sub.stripe_subscription_id);
      if (!s.cancel_at_period_end && !s.cancel_at) applied = !!(await postponeNextCharge(s, REFERRER_BONUS_DAYS));
    } catch (e) {
      console.error("[referral] semaine du parrain non appliquée sur Stripe :", (e as Error).message);
    }
  }
  if (!applied) {
    await mustSucceed(supabaseAdmin
      .from("users")
      .update({ referral_free_days: (Number(referrer.referral_free_days) || 0) + REFERRER_BONUS_DAYS })
      .eq("id", referrer.id));
  }
  await notify({
    userId: referrer.auth_id,
    type: "subscription",
    title: "Une semaine offerte",
    body: applied
      ? "Votre filleul s'est abonné : votre prochaine échéance est repoussée d'une semaine."
      : "Votre filleul s'est abonné : une semaine gratuite s'ajoutera à votre prochain abonnement.",
    link: "/parent/subscription",
  }).catch(() => undefined);
}
