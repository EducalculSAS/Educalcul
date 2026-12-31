import { redirect } from "next/navigation";
import type { ReferralCodeWithUses } from "@/components/parent/SubscriptionClient";
import type { BillingInvoice } from "@/lib/parentSubscriptionDetails";
import { getServerUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { normalizePricingConfig, DEFAULT_PRICING_CONFIG } from "@/lib/pricingConfig";
import { fetchParentSubscriptionDetails } from "@/lib/parentSubscriptionDetails";
import { currentPlanOf } from "@/lib/currentPlan";
import { isTrialEligible } from "@/lib/trialEligibility";
import { canWithdraw } from "@/lib/withdrawal";
import SubscriptionClient from "@/components/parent/SubscriptionClient";

function generateReferralCode(length = 8) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export default async function SubscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const isNewSignup = sp?.new === "true";

  // Le flow "nouvelle inscription" lit ses données depuis le sessionStorage
  // du navigateur (saisies avant paiement) : rien à prérécupérer côté serveur.
  if (isNewSignup) {
    return (
      <SubscriptionClient
        authId={null}
        authEmail={null}
        initialPlans={[]}
        initialPricingConfig={DEFAULT_PRICING_CONFIG}
        initialReferralCode={null}
        initialPendingDiscount={0}
        initialCurrentPlan={null}
        initialBillingHistory={[]}
      />
    );
  }

  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");

  const supabase = await createSupabaseServerClient();
  const [{ data: { session } }, { data: plansData }, { data: pricingRow }, { data: userRow }, subDetails, { data: existing }, trialEligible, withdrawable] = await Promise.all([
    supabase.auth.getSession(),
    supabaseAdmin
      .from("subscription_plans")
      .select("*")
      .order("sort_order", { ascending: true }).order("id", { ascending: true }),
    supabaseAdmin
      .from("app_settings")
      .select("value")
      .eq("key", "pricing_config")
      .maybeSingle(),
    supabaseAdmin
      .from("users")
      .select("id, first_name, last_name, pending_discount_percent, referral_free_days")
      .eq("id", authUser.id)
      .maybeSingle(),
    fetchParentSubscriptionDetails(authUser.authId).catch((err) => {
      console.error("subscription-details fetch failed:", err);
      return { subscription: null, invoices: [] as BillingInvoice[] };
    }),
    supabaseAdmin.from("referral_codes").select("*").eq("owner_user_id", authUser.id).eq("is_active", true).maybeSingle(),
    isTrialEligible(authUser.authId),
    canWithdraw(authUser.authId),
  ]);
  const authEmail = session?.user?.email ?? null;
  const plans = (plansData || []).filter((p) => p.is_active);
  const pricingConfig = pricingRow?.value ? normalizePricingConfig(pricingRow.value) : DEFAULT_PRICING_CONFIG;

  let referralCode: ReferralCodeWithUses | null = null;
  if (userRow) {
    if (existing) {
      const { data: uses } = await supabaseAdmin
        .from("referral_uses")
        // Prénom seul : le nom et l'e-mail d'un filleul ne regardent pas son parrain.
        .select("id, used_at, used_by_user_id, users:used_by_user_id(first_name)")
        .eq("referral_code_id", existing.id)
        .order("used_at", { ascending: false });
      referralCode = { ...existing, uses: uses || [] };
    } else {
      const name = [userRow.first_name, userRow.last_name].filter(Boolean).join("").toUpperCase().replace(/\s/g, "").slice(0, 5);
      const suffix = generateReferralCode(4);
      const code = name ? `${name}${suffix}` : generateReferralCode(8);
      const { data: created } = await supabaseAdmin
        .from("referral_codes")
        .insert({
          code,
          owner_user_id: userRow.id,
          discount_type: "percent",
          discount_value: 10,
          is_active: true,
          description: `Code parrainage de ${userRow.first_name || "utilisateur"}`,
        })
        .select()
        .single();
      referralCode = created ? { ...created, uses: [] } : null;
    }
  }

  // Les formules retirées de la vente comptent aussi : on nomme celle qui s'est terminée.
  const shown = currentPlanOf(subDetails.subscription, plansData || []);
  const currentPlan = { ...shown, plan_name: plansData?.find((p) => String(p.id) === String(shown.plan_id))?.name ?? null };

  return (
    <SubscriptionClient
      authId={authUser.authId}
      authEmail={authEmail}
      initialPlans={plans}
      initialPricingConfig={pricingConfig}
      initialReferralCode={referralCode}
      initialPendingDiscount={userRow?.pending_discount_percent || 0}
      initialReferralFreeDays={userRow?.referral_free_days || 0}
      initialCurrentPlan={currentPlan}
      initialBillingHistory={subDetails.invoices || []}
      trialEligible={trialEligible}
      canWithdraw={withdrawable}
    />
  );
}
