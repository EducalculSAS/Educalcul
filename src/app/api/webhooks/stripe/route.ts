import { reconcileCosmeticsForFamily } from "@/lib/cosmeticEntitlements";
import { NextResponse } from "next/server";
import { stripe, subscriptionIsEntitled, subscriptionPeriodEnd, subscriptionPeriodStart } from "@/lib/stripe";
import { subscriptionFields } from "@/lib/stripeSync";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { mustSucceed } from "@/lib/mustSucceed";
import { once } from "@/lib/stripeOnce";
import { frDate, getSubscriber, mail } from "@/lib/stripeSubscriber";
import { recordPayment } from "@/lib/stripePayment";
import { cancelPreviousSubscription } from "@/lib/replaceSubscription";
import {
  cancellationRevokedEmail, cancellationScheduledEmail, paymentFailedEmail,
  subscriptionEndedEmail, trialEndingEmail, trialStartedEmail,
} from "@/lib/emailTemplates";
import { notify } from "@/lib/notify";
import { startEmailVerification } from "@/lib/emailVerification";
import { formatRecurringAmount } from "@/lib/billingPeriods";
import Stripe from "stripe";

/** Champs lus selon la version de l'API Stripe : `current_period_end` (ancienne, sur l'abonnement) ou sur ses lignes (récente) ; `subscription` de la facture (ancienne) ou `parent.subscription_details` (récente). */
type StripeSubscriptionCompat = Stripe.Subscription & { current_period_end?: number };
type StripeInvoiceCompat = Stripe.Invoice & { subscription?: string | { id: string } | null; parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null };
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";

/** L'abonnement a changé ou pris fin : le contour et la couleur de nom que la formule ne permet plus sont retirés (parent et enfants). */
async function syncCosmetics(stripeSubscriptionId: string) {
  try {
    const { data: row } = await supabaseAdmin.from("subscriptions").select("user_id").eq("stripe_subscription_id", stripeSubscriptionId).maybeSingle();
    if (row?.user_id) await reconcileCosmeticsForFamily(row.user_id);
  } catch (e) {
    console.error("[stripe-webhook] cosmétiques non mis à jour", (e as Error).message);
  }
}

/** Les événements arrivent dans le désordre : on écrit l'état actuel chez Stripe, jamais celui de l'événement. */
async function syncFromStripe(subId: string) {
  const fields = subscriptionFields(await stripe.subscriptions.retrieve(subId));
  await mustSucceed(supabaseAdmin.from("subscriptions").update(fields).eq("stripe_subscription_id", subId));
  await syncCosmetics(subId);
  return fields;
}

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret || !sig) {
    return NextResponse.json({ error: "Webhook secret missing" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err: unknown) {
    console.error("Webhook signature failed:", errMessage(err));
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err) || String(err)) }, { status: 400 });
  }

  // Stripe garantit une livraison "au moins une fois" — un meme evenement
  // (meme event.id) peut legitimement arriver deux fois (retry, double
  // forwarding...). Constate en test : checkout.session.completed livre deux
  // fois de suite, dupliquant l'entree referral_uses et l'email de bienvenue.
  // L'insert echoue sur la contrainte PRIMARY KEY si l'event a deja ete traite
  // — on s'arrete alors immediatement, avant tout effet de bord.
  const { error: dedupeError } = await supabaseAdmin
    .from("stripe_processed_events")
    .insert({ event_id: event.id });
  if (dedupeError) {
    if (dedupeError.code === "23505") {
      return NextResponse.json({ received: true, duplicate: true });
    }
    console.error("[webhook] Could not record processed event:", dedupeError.message);
    // Ne bloque pas le traitement pour une erreur de journalisation seule.
  }

  try {
    switch (event.type) {

      // ── Checkout completed → create subscription in DB ─────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;   // auth_id
        const planId = session.metadata?.planId;   // numeric plan id as string

        if (!userId || !planId) break;

        // ── Nouvel inscrit : le profil public.users n'existe pas encore — le
        // compte Auth a été créé AVANT paiement (create-checkout-session) mais
        // sans profil, pour qu'il n'ait aucun accès tant que Stripe n'a pas
        // confirmé le paiement. C'est ICI, et seulement ici, qu'il est créé. ──
        if (session.metadata?.isNewSignup === "true") {
          const { data: existingProfile } = await mustSucceed(supabaseAdmin
            .from("users")
            .select("id")
            .eq("auth_id", userId)
            .maybeSingle());

          if (!existingProfile) {
            const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId);
            const meta = authUser?.user?.user_metadata || {};
            const profileEmail = authUser?.user?.email || session.customer_details?.email || "";

            // Échec (ou course avec un autre envoi) : Stripe réessaie, et trouve alors le profil s'il existe.
            await mustSucceed(supabaseAdmin.from("users").insert({
              auth_id: userId,
              first_name: meta.first_name || "",
              last_name: meta.last_name || "",
              email: profileEmail,
              role: meta.role === "child" ? "child" : "parent",
              status: "active",
              // Inscription commencée avant ce contrôle : pas de date inventée, le compte payé est créé quand même.
              cgu_accepted_at: authUser?.user?.app_metadata?.cgu_accepted_at ?? null,
            }));

            if (profileEmail) {
              // E-mail de bienvenue avec le lien de vérification de l'adresse (vérifié d'office pour un compte Google).
              await startEmailVerification({ authId: userId, email: profileEmail, firstName: meta.first_name || "", paid: true })
                .catch((e) => console.warn("[webhook] vérification d'e-mail non lancée :", e));
            }
          }
        }

        const stripeSub = session.subscription ? await stripe.subscriptions.retrieve(session.subscription as string) : null;
        let periodEnd: string | null = null;
        let stripeSubId: string | null = null;
        if (stripeSub) {
          // Lecture compatible avec toutes les versions de l'API Stripe (voir
          // subscriptionPeriodEnd) : l'ancienne lecture directe donnait une
          // date invalide avec l'API récente et faisait échouer l'événement.
          periodEnd = subscriptionPeriodEnd(stripeSub);
          stripeSubId = stripeSub.id;
        }

        // Rejeu tardif d'un abonnement qui ne donne plus accès : la ligne actuelle et son abonnement restent.
        if (!stripeSub || subscriptionIsEntitled(stripeSub)) {
          await cancelPreviousSubscription(userId, stripeSubId);

          await mustSucceed(supabaseAdmin.from("subscriptions").upsert({
            user_id: userId,
            plan_id: planId,
            status: "active",
            stripe_customer_id: session.customer as string,
            stripe_subscription_id: stripeSubId,
            current_period_start: subscriptionPeriodStart(stripeSub) ?? new Date().toISOString(),
            current_period_end: periodEnd,
            cancel_at_period_end: false,
            updated_at: new Date().toISOString(),
          }, { onConflict: "user_id" }));
        }

        // Enregistre l'usage du code de parrainage, mais NE recompense PAS
        // encore le parrain ici : cet evenement se declenche aussi pour un
        // simple debut d'essai (0€ preleve). La recompense (10% pour le
        // parrain) n'est appliquee qu'au premier VRAI paiement du filleul,
        // voir lib/stripePayment.ts (confirmed_paid).
        // Remise de parrain utilisée pour ce paiement : consommée maintenant que la commande est confirmée.
        if (session.metadata?.pendingDiscountUsed === "true") {
          await mustSucceed(supabaseAdmin.from("users").update({ pending_discount_percent: 0 }).eq("auth_id", userId));
        }
        // Semaines gagnées comme parrain, ajoutées à l'essai de cet abonnement : consommées maintenant.
        const creditUsed = Number(session.metadata?.referralCreditDays) || 0;
        if (creditUsed > 0) {
          await once(`credit:${session.id}`, async () => {
            const { data: me } = await mustSucceed(supabaseAdmin.from("users").select("id, referral_free_days").eq("auth_id", userId).maybeSingle());
            if (me) await mustSucceed(supabaseAdmin.from("users").update({ referral_free_days: Math.max(0, (Number(me.referral_free_days) || 0) - creditUsed) }).eq("id", me.id));
          });
        }

        const referralCode = session.metadata?.referralCode;
        if (referralCode) {
          const [{ data: rc }, { data: userRow }] = await Promise.all([
            mustSucceed(supabaseAdmin.from("referral_codes").select("id, current_uses").eq("code", referralCode).maybeSingle()),
            mustSucceed(supabaseAdmin.from("users").select("id").eq("auth_id", userId).maybeSingle()),
          ]);
          // Une seule utilisation par compte (le code a pu être enregistré avant, à l'inscription Google).
          const { data: knownUse } = userRow
            ? await mustSucceed(supabaseAdmin.from("referral_uses").select("id").eq("used_by_user_id", userRow.id).limit(1).maybeSingle())
            : { data: null };
          if (rc && userRow && !knownUse) {
            const { data: use } = await mustSucceed(supabaseAdmin.from("referral_uses").insert({ referral_code_id: rc.id, used_by_user_id: userRow.id }).select("id").single());
            const { error: countError } = await supabaseAdmin.from("referral_codes").update({ current_uses: rc.current_uses + 1 }).eq("id", rc.id);
            if (countError) {
              // Utilisation retirée : le rejeu refait les deux écritures.
              await supabaseAdmin.from("referral_uses").delete().eq("id", use!.id);
              throw new Error(countError.message);
            }
          }
        }

        // Après la ligne et le parrainage. Un essai (0 €) ne passe pas ici.
        if (session.payment_status === "paid" && (session.amount_total ?? 0) > 0 && session.invoice) {
          await recordPayment(await stripe.invoices.retrieve(session.invoice as string), stripeSubId);
        }

        // Les e-mails en dernier : après eux plus rien n'échoue, un rejeu ne les renvoie donc pas.
        // Essai gratuit : aucun paiement donc aucun autre email. On annonce
        // la fin de l'essai et le montant du premier prélèvement.
        if (stripeSub?.status === "trialing" && stripeSub.trial_end) {
          const subscriber = await getSubscriber("stripe_subscription_id", stripeSub.id);
          const price = stripeSub.items?.data?.[0]?.price;
          if (subscriber && price?.unit_amount != null) {
            const amount = formatRecurringAmount(price.unit_amount, price.recurring);
            await mail(subscriber, trialStartedEmail(subscriber.firstName, subscriber.planName, frDate(stripeSub.trial_end)!, amount));
          }
        }
        break;
      }

      // ── Subscription updated (renewal, upgrade, downgrade) ──────────────
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        // Depuis l'API Stripe 2025-07-30 ("basil"), current_period_end n'est
        // plus sur l'objet subscription mais sur chaque item de facturation.
        const rawPeriodEnd = (sub as StripeSubscriptionCompat).current_period_end ?? sub.items?.data?.[0]?.current_period_end;
        const update = await syncFromStripe(sub.id);
        const isEntitled = update.status === "active";
        const scheduled = subscriptionFields(sub).cancel_at_period_end;

        // Confirmation écrite de la résiliation avec sa date d'effet
        // (Code de la consommation, art. L.215-1-1), ou de son annulation.
        const prev = (event.data.previous_attributes || {}) as Partial<Stripe.Subscription>;
        if (isEntitled && ("cancel_at_period_end" in prev || "cancel_at" in prev)) {
          // Pendant un essai, Stripe remplit aussi cancel_at en même temps que
          // cancel_at_period_end : une date de fin qui n'apparaît pas dans les
          // anciennes valeurs en découle, elle n'existait pas avant.
          const periodEndChanged = "cancel_at_period_end" in prev;
          const wasScheduled = !!(periodEndChanged ? prev.cancel_at_period_end : sub.cancel_at_period_end)
            || !!("cancel_at" in prev ? prev.cancel_at : periodEndChanged ? null : sub.cancel_at);
          if (wasScheduled !== scheduled) {
            const subscriber = await getSubscriber("stripe_subscription_id", sub.id);
            const endDate = frDate(sub.cancel_at || rawPeriodEnd);
            if (subscriber) {
              await mail(subscriber, scheduled
                ? cancellationScheduledEmail(subscriber.firstName, subscriber.planName, endDate || "la fin de la période en cours")
                : cancellationRevokedEmail(subscriber.firstName, subscriber.planName, endDate));
              await notify({
                userId: subscriber.authId,
                type: "subscription",
                title: scheduled ? "Résiliation confirmée" : "Abonnement réactivé",
                body: scheduled ? `Accès jusqu'au ${endDate}` : "Votre abonnement continue",
                link: "/parent/subscription",
              });
            }
          }
        }
        break;
      }

      // ── Trial ends in 3 days → rappel avec le montant du premier prélèvement ──
      case "customer.subscription.trial_will_end": {
        const sub = event.data.object as Stripe.Subscription;
        // Déjà résilié pendant l'essai : rien à rappeler.
        // `free_time` : ce n'est pas un essai mais du temps offert à un abonné (voir postponeCharge.ts).
        if (!sub.trial_end || sub.cancel_at_period_end || sub.cancel_at || sub.metadata?.free_time) break;
        const subscriber = await getSubscriber("stripe_subscription_id", sub.id);
        const price = sub.items?.data?.[0]?.price;
        if (subscriber && price?.unit_amount != null) {
          const amount = formatRecurringAmount(price.unit_amount, price.recurring);
          await mail(subscriber, trialEndingEmail(subscriber.firstName, subscriber.planName, frDate(sub.trial_end)!, amount));
          await notify({ userId: subscriber.authId, type: "subscription", title: "Votre essai se termine bientôt", body: `Fin de l'essai le ${frDate(sub.trial_end)}`, link: "/parent/subscription" });
        }
        break;
      }

      // ── Subscription cancelled ──────────────────────────────────────────
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const { data: ended } = await mustSucceed(supabaseAdmin.from("subscriptions").update({
          status: "cancelled",
          updated_at: new Date().toISOString(),
        }).eq("stripe_subscription_id", sub.id).select("id"));
        await syncCosmetics(sub.id);
        // Aucune ligne : ancien abonnement remplacé par un changement de
        // formule, ou compte supprimé : pas d'email « abonnement terminé ».
        // Rétractation : son propre email a déjà été envoyé (src/lib/withdrawal.ts).
        if (ended?.length && sub.metadata?.withdrawn !== "true") {
          const subscriber = await getSubscriber("stripe_subscription_id", sub.id);
          if (subscriber) await mail(subscriber, subscriptionEndedEmail(subscriber.firstName, subscriber.planName));
        }
        break;
      }

      // ── Invoice paid (renewal confirmed) ────────────────────────────────
      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        // Depuis l'API Stripe recente ("basil"+), invoice.subscription n'existe
        // plus a la racine — l'id migre sous invoice.parent.subscription_details.
        // Sans le fallback, subId etait TOUJOURS undefined et tout ce bloc
        // (reactivation apres paiement, recompense de parrainage, has_paid)
        // ne s'executait jamais, silencieusement. Trouve en testant un vrai
        // paiement de bout en bout (essai termine -> facture reelle payee).
        const subId = ((invoice as StripeInvoiceCompat).subscription || (invoice as StripeInvoiceCompat).parent?.subscription_details?.subscription) as string | undefined;
        if (subId) await syncFromStripe(subId);

        // Premier paiement d'une commande : traité par checkout.session.completed, car cette facture peut arriver
        // avant que la ligne existe.
        if (invoice.billing_reason !== "subscription_create") await recordPayment(invoice, subId);
        break;
      }

      // ── Invoice failed ───────────────────────────────────────────────────
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        // Meme bascule d'API que invoice.payment_succeeded ci-dessus — sans le
        // fallback, un paiement de renouvellement refuse ne marquait JAMAIS le
        // compte "past_due", qui gardait donc un acces complet malgre l'echec.
        const failedSubId = ((invoice as StripeInvoiceCompat).subscription || (invoice as StripeInvoiceCompat).parent?.subscription_details?.subscription) as string | undefined;
        if (failedSubId) await syncFromStripe(failedSubId);

        // Email paiement échoué + notification urgente
        const user = await getSubscriber("stripe_customer_id", invoice.customer as string);
        if (user) {
          await mail(user, paymentFailedEmail(user.firstName));
          await notify({ userId: user.authId, type: "payment_failed", title: "Échec du paiement", body: "Mettez à jour votre moyen de paiement", link: "/parent/subscription" });
        }
        break;
      }
    }
  } catch (err: unknown) {
    console.error("Webhook handler error:", err);
    // Le traitement a échoué : on « oublie » l'événement pour que la nouvelle tentative de Stripe (réponse 500) soit
    // traitée. Sans ça, la ligne posée plus haut faisait répondre « doublon » à chaque relivraison : l'abonnement
    // payé n'était alors jamais créé.
    if (!dedupeError) {
      await supabaseAdmin.from("stripe_processed_events").delete().eq("event_id", event.id).then(() => undefined, () => undefined);
    }
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err) || String(err)) }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
