"use client";

import { parseOrNull } from "@/lib/validate";
import { subscriptionPlanSchema } from "@/lib/schemas";
import type { Row } from "@/types/db";
import type { BillingInvoice } from "@/lib/parentSubscriptionDetails";

/** Code de parrainage du parent, avec ses utilisations (et le filleul qui l'a utilisé). */
export interface ReferralCodeWithUses extends Row<"referral_codes"> {
  uses?: (Row<"referral_uses"> & { users?: { first_name: string | null; last_name: string | null; email: string } | null })[];
}
/** Abonnement du parent, ou un abonnement vide « gratuit » quand il n'en a pas. */
export type CurrentSubscription = Partial<Omit<Row<"subscriptions">, "plan_id">> & {
  plan_id: Row<"subscriptions">["plan_id"] | null;
  status: string;
  /** Abonnement payant terminé : date de fin et formule d'avant (le compte est alors sur la formule gratuite). */
  ended_at?: string | null;
  ended_plan_id?: string | null;
  ended_plan_name?: string | null;
};
import PageHero from "@/components/PageHero";
import PageLoader from "@/components/PageLoader";
import AppLoader from "@/components/AppLoader";
import { useState, useEffect, Suspense } from "react";
import ReferralRewards from "@/components/parent/ReferralRewards";
import BillingHistory from "@/components/parent/BillingHistory";
import ReferralSection from "@/components/parent/ReferralSection";
import SignupPlanCard from "@/components/parent/SignupPlanCard";
import { useCheckoutReturn } from "@/components/parent/useCheckoutReturn";
import CheckoutDialog, { type Offer } from "@/components/parent/CheckoutDialog";
import CurrentSubscriptionCard from "@/components/parent/CurrentSubscriptionCard";
import { useToast } from "@/components/Toast";
import { useRouter, useSearchParams } from "next/navigation";
import PlanChooser, { toChooserPlans } from "@/components/PlanChooser";
import { computeCustomPlan, type CustomPlanConfig } from "@/lib/customPlanPricing";
import { type PricingConfig } from "@/lib/pricingConfig";
import { getSignupSession, patchSignupSession, clearSignupSession, type SignupData } from "@/lib/signupSession";
import { useConfirm } from "@/components/ConfirmDialog";

export interface SubscriptionPlan {
  id: number;
  name: string;
  price: number;
  billing_interval: string;
  features: Record<string, boolean | number | string | null> | null;
  description: string | null;
  trial_days: number;
  promo_description: string | null;
  is_active: boolean;
  sort_order: number;
}

type Props = {
  authId: string | null;
  authEmail: string | null;
  initialPlans: SubscriptionPlan[];
  initialPricingConfig: PricingConfig;
  initialReferralCode: ReferralCodeWithUses | null;
  initialPendingDiscount: number;
  /** Jours gratuits gagnés comme parrain, en attente d'un abonnement (voir src/lib/referral.ts). */
  initialReferralFreeDays?: number;
  initialCurrentPlan: CurrentSubscription | null;
  initialBillingHistory: BillingInvoice[];
  /** false : essai gratuit déjà utilisé (décidé par le serveur), on ne l'annonce plus. */
  trialEligible?: boolean;
  canWithdraw?: boolean;
};

/** Page abonnement : le flow "nouvelle inscription" (isNewSignup) dépend du
 * sessionStorage du navigateur (données saisies avant paiement) et ne peut
 * pas être prérendu côté serveur. Le flow normal (gestion d'un abonnement
 * existant) reçoit maintenant tout — plans, config tarifs, code parrainage,
 * réduction en attente, ET le détail Stripe (abonnement + factures) — déjà
 * chargé du serveur ; plus aucun aller-retour client au premier affichage. */
function SubscriptionPageContent({
  authId,
  authEmail,
  initialPlans,
  initialPricingConfig,
  initialReferralCode,
  initialPendingDiscount,
  initialReferralFreeDays,
  initialCurrentPlan,
  initialBillingHistory,
  trialEligible = true,
  canWithdraw = false,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isNewSignup = searchParams.get("new") === "true";
  const [loading, setLoading] = useState(isNewSignup);
  const [plans] = useState<SubscriptionPlan[]>(initialPlans);
  // Toutes chargées côté serveur et jamais modifiées côté client (un retour
  // de checkout re-render le composant serveur via router.replace, voir plus
  // bas) : pas besoin d'état local.
  const currentPlan = initialCurrentPlan;
  const user = isNewSignup || !authId ? null : { id: authId, email: authEmail };
  const [processingPlanId, setProcessingPlanId] = useState<number | null>(null);
  const { error: toastError } = useToast();
  const [pendingDiscount] = useState(initialPendingDiscount);
  const referralFreeDays = initialReferralFreeDays ?? 0;
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [signupData, setSignupData] = useState<SignupData | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [pricingConfig] = useState<PricingConfig>(initialPricingConfig);
  const confirm = useConfirm();
  const running = !!currentPlan?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(currentPlan.status);
  const confirmFree = async () =>
    !running || confirm("Votre formule actuelle reste active jusqu'à la fin de la période déjà payée, puis vous passez à la formule gratuite. Aucun nouveau prélèvement n'aura lieu.", {
      title: "Passer à la formule gratuite",
      confirmLabel: "Continuer",
      danger: false,
    });

  useEffect(() => {
    if (isNewSignup) {
      (async () => {
        try {
          const s = await getSignupSession();
          const plan = s.selectedPlan && !s.selectedPlan.custom ? parseOrNull(subscriptionPlanSchema, s.selectedPlan, "signup.selectedPlan") : null;
          if (!plan || !s.data) {
            router.push("/auth/inscription");
            return;
          }
          setSelectedPlan(plan);
          setSignupData(s.data);
          setLoading(false);
        } catch (error) {
          console.error("Error loading signup data:", error);
          router.push("/auth/inscription");
        }
      })();
      return;
    }

    // NORMAL FLOW : tout arrive déjà chargé du serveur (props) — rien à faire.
    // Un retour de checkout Stripe déclenche un router.replace vers cette
    // même page (voir plus bas), ce qui refait tourner le composant serveur
    // et rapporte un abonnement à jour — pas besoin d'un fetch client ici.
    if (!authId) {
      router.push("/auth/connexion");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNewSignup, authId]);

  useCheckoutReturn(isNewSignup, signupData);

  /** Formule choisie : la fenêtre de commande si elle est payante ; sinon (gratuite, inscription) directement le serveur. */
  const handleSubscribe = async (planId: number, acceptCgv = false) => {
    if (!isNewSignup) {
      if (!user) return router.push("/auth/connexion?redirect=/parent/subscription");
      const plan = plans.find((p) => p.id === planId);
      if (!plan) return;
      if (Number(plan.price) > 0) {
        return setOffer({ name: plan.name, price: Number(plan.price), interval: plan.billing_interval, trialDays: trialEligible ? plan.trial_days : 0, body: { planId } });
      }
      if (!(await confirmFree())) return;
    }
    setProcessingPlanId(planId);
    try {
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isNewSignup && signupData
          ? {
              planId,
              acceptCgv,
              isNewSignup: true,
              email: signupData.email,
              firstName: signupData.firstName,
              lastName: signupData.lastName,
              password: signupData.password,
              referralCode: signupData.referralCode || undefined,
            }
          : { planId, userId: user?.id, email: user?.email }),
      });
      const data = await response.json();
      if (data.url) {
        if (isNewSignup && data.authId) await patchSignupSession({ pendingAuthId: data.authId });
        window.location.href = data.url;
      } else {
        console.error("Erreur lors de la création de la session:", data.error);
        toastError("Une erreur est survenue. Veuillez réessayer.");
        setProcessingPlanId(null);
      }
    } catch (error) {
      console.error("Erreur:", error);
      toastError("Une erreur est survenue. Veuillez réessayer.");
      setProcessingPlanId(null);
    }
  };

  const handleSubscribeCustom = (cfg: CustomPlanConfig) => {
    if (!user) return router.push("/auth/connexion?redirect=/parent/subscription");
    const computed = computeCustomPlan(cfg, pricingConfig.custom);
    if (computed) setOffer({ name: "Formule sur mesure", price: computed.price, interval: "month", trialDays: 0, body: { customConfig: { config: cfg } } });
  };

  /** Reprendre la formule terminée ; si elle n'est plus vendue, montrer les formules. */
  const resume = () => {
    const previous = plans.find((p) => String(p.id) === currentPlan?.ended_plan_id);
    if (previous) void handleSubscribe(previous.id);
    else document.getElementById("formules")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleCancel = () => {
    clearSignupSession();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <PageLoader className="h-32" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--greek-cream)]">
      {/* Hero Header */}
      <PageHero
        emblem="crown"
        title={isNewSignup ? "Choisir un plan" : "Mon abonnement"}
        badge="Formule"
        subtitle={isNewSignup ? "Finalisez votre inscription en choisissant un plan." : "Gérez votre formule et accédez à vos factures."}
      />

      <div className="container mx-auto px-4 pb-12 max-w-6xl">
        {!isNewSignup && (
          <CurrentSubscriptionCard
            currentPlan={currentPlan}
            planName={plans.find((p) => String(p.id) === String(currentPlan?.plan_id))?.name || (currentPlan?.plan_id ? "Plan actif" : "Gratuit")}
            canWithdraw={canWithdraw}
            authEmail={authEmail}
            onResume={resume}
          />
        )}

        {!isNewSignup && <ReferralRewards freeDays={referralFreeDays} discount={pendingDiscount} trialEligible={trialEligible} />}

        {/* Pricing Plans */}
        {isNewSignup ? (
          selectedPlan && (
            <SignupPlanCard
              plan={selectedPlan}
              trialEligible={trialEligible}
              processing={processingPlanId === selectedPlan.id}
              onCancel={handleCancel}
              onPay={(acceptCgv) => handleSubscribe(selectedPlan.id, acceptCgv)}
            />
          )
        ) : (
          <div id="formules" className="mb-16 scroll-mt-[calc(var(--header-h)+1rem)]">
            <PlanChooser
              plans={toChooserPlans(plans)}
              onChoosePlan={(plan) => handleSubscribe(Number(plan.id))}
              onChooseCustom={handleSubscribeCustom}
              planCta={(plan) => Number(plan.price) === 0 ? "Choisir" : trialEligible && plan.trial_days > 0 ? "Essai gratuit" : "S'abonner"}
              trialEligible={trialEligible}
              customCtaLabel="S'abonner"
              processingKey={processingPlanId}
              currentPlanId={currentPlan?.plan_id ?? null}
              labels={pricingConfig}
              customPricing={pricingConfig.custom}
            />
          </div>
        )}

        {offer && user && (
          <CheckoutDialog offer={offer} user={user} replaces={running} freeDays={referralFreeDays} discount={pendingDiscount} onClose={() => setOffer(null)} />
        )}

        {!isNewSignup && <BillingHistory billingHistory={initialBillingHistory} />}

        {!isNewSignup && <ReferralSection referral={initialReferralCode} />}
      </div>
    </div>
  );
}

export default function SubscriptionClient(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><AppLoader /></div>}>
      <SubscriptionPageContent {...props} />
    </Suspense>
  );
}
