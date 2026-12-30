import { reconcileCosmeticsForFamily } from "@/lib/cosmeticEntitlements";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { periodDays as periodDaysOf } from "@/lib/billingPeriods";

/**
 * Attribution d'un abonnement par un admin, SANS passer par Stripe.
 *
 * À ne pas confondre avec l'action `set_plan` "normale" (voir
 * src/app/api/admin/user-detail/route.ts), qui exige une facturation Stripe
 * réelle pour tout plan payant : c'est volontaire, un bug passé marquait un
 * abonnement "active" alors que Stripe avait échoué, donnant un accès payant
 * jamais facturé sans que personne ne le voie.
 *
 * Ici l'absence de facturation est au contraire le but recherché et explicite
 * (compte offert, test, partenariat, élève sans parent payeur). L'état reste
 * reconnaissable en base : `has_paid = false` et aucun identifiant Stripe, ce
 * qui distingue un abonnement offert d'un abonnement réellement payé.
 */

export type BillingMode = "stripe" | "offert";

export function isBillingMode(value: unknown): value is BillingMode {
  return value === "stripe" || value === "offert";
}

export interface SubscriptionOwner {
  /** Compte dont l'abonnement fait foi (celui du parent pour un élève rattaché). */
  authId: string;
  parent: { id: number; first_name: string | null; last_name: string | null; email: string | null } | null;
}

/** Même règle que le site (voir access/account.ts) : un élève rattaché dépend de l'abonnement de son parent. */
export async function resolveSubscriptionOwner(user: { auth_id: string; role: string; parent_id?: number | null }): Promise<SubscriptionOwner> {
  if (user.role !== "child" || !user.parent_id) return { authId: user.auth_id, parent: null };
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("id, auth_id, first_name, last_name, email")
    .eq("id", user.parent_id)
    .maybeSingle();
  // Une panne de lecture ne doit pas faire retomber sur le compte de l'enfant.
  if (error) throw error;
  if (!data?.auth_id) return { authId: user.auth_id, parent: null };
  const { auth_id, ...parent } = data;
  return { authId: auth_id, parent };
}

/** Nom affiché d'un parent dans les messages de l'admin. */
export function parentName(parent: NonNullable<SubscriptionOwner["parent"]>): string {
  return [parent.first_name, parent.last_name].filter(Boolean).join(" ") || parent.email || "parent";
}

/** Abonnement que Stripe continue de prélever : en effacer les identifiants couperait le lien sans arrêter la facturation. */
export function hasRunningStripeSubscription(sub: { stripe_subscription_id?: string | null; status?: string | null } | null | undefined): boolean {
  return !!sub?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(sub.status ?? "");
}

export async function grantOfferedSubscription(params: {
  authId: string;
  planId: number | string;
  /** Durée forcée en jours ; sinon déduite de l'intervalle de facturation du plan. */
  days?: number | null;
}): Promise<{ ok: true; planName: string | null } | { ok: false; error: string }> {
  const { authId, planId, days } = params;

  const { data: plan } = await supabaseAdmin
    .from("subscription_plans")
    .select("name, billing_interval")
    .eq("id", Number(planId))
    .maybeSingle();

  if (!plan) return { ok: false, error: "Plan introuvable" };

  const { data: current, error: currentError } = await supabaseAdmin
    .from("subscriptions")
    .select("status, stripe_subscription_id")
    .eq("user_id", authId)
    .maybeSingle();
  if (currentError) return { ok: false, error: currentError.message };
  if (hasRunningStripeSubscription(current)) {
    return {
      ok: false,
      error: "Ce compte a un abonnement Stripe encore en cours : lui offrir une formule effacerait le lien et le client continuerait d'être prélevé. Résiliez d'abord cet abonnement.",
    };
  }

  const periodDays =
    days && Number.isFinite(days) && days > 0
      ? days
      : periodDaysOf(plan.billing_interval);

  const now = new Date();
  const end = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);

  const { error } = await supabaseAdmin.from("subscriptions").upsert(
    {
      user_id: authId,
      plan_id: String(planId),
      status: "active",
      // Aucun identifiant Stripe : c'est ce qui rend l'abonnement offert
      // reconnaissable, et ce qui empêche le portail de facturation de
      // prétendre gérer un abonnement qui n'existe pas chez Stripe.
      stripe_subscription_id: null,
      stripe_customer_id: null,
      // has_paid reste false : aucun paiement réel n'a eu lieu. Le webhook
      // Stripe est seul habilité à le passer à true (il sert notamment aux
      // récompenses de parrainage, qui ne doivent pas se déclencher sur un
      // compte offert).
      has_paid: false,
      cancel_at_period_end: false,
      renewal_reminder_for: null,
      current_period_start: now.toISOString(),
      current_period_end: end.toISOString(),
      updated_at: now.toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) return { ok: false, error: error.message };
  await reconcileCosmeticsForFamily(authId).catch((e) => console.error("[grant-subscription] cosmétiques non mis à jour", (e as Error).message));

  return { ok: true, planName: plan.name ?? null };
}
