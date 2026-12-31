"use client";

import { useState, useEffect } from "react";
import LoaderDots from "@/components/LoaderDots";
import { useRouter } from "next/navigation";
import { getPendingSignupPassword } from "@/lib/pendingSignupPassword";
import { getSignupSession, patchSignupSession } from "@/lib/signupSession";
import { ArrowLeft } from "lucide-react";
import PlanChooser, { type ChooserPlan } from "@/components/PlanChooser";
import { DEFAULT_PRICING_CONFIG, type PricingConfig } from "@/lib/pricingConfig";
import GlassButton from "@/components/ui/GlassButton";
import { periodSuffix } from "@/lib/billingPeriods";
import { formatEuros } from "@/lib/seo/pricing";

interface Plan extends ChooserPlan {
  is_active: boolean;
  sort_order: number;
}

const intervalLabel = periodSuffix;

export default function SelectPlan() {
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [backTo, setBackTo] = useState("/auth/inscription");
  const [processingKey, setProcessingKey] = useState<string | number | null>(null);
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>(DEFAULT_PRICING_CONFIG);

  useEffect(() => {
    (async () => {
      const s = await getSignupSession();
      const stored = s.data;
      const signupMode = s.mode;
      if (signupMode === "google") setBackTo("/auth/inscription/complete-google");

      // Le mot de passe n'est jamais persisté côté serveur ni en stockage
      // navigateur (voir pendingSignupPassword.ts) : s'il a été perdu
      // (rechargement de page, navigation directe), on renvoie l'utilisateur
      // ressaisir ses infos plutôt que de tenter une création de compte sans
      // mot de passe.
      if ((!stored || (signupMode === "email" && !getPendingSignupPassword())) && signupMode !== "google") {
        router.push("/auth/inscription");
        return;
      }
    })();

    fetch("/api/admin/subscriptions")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((data) => {
        setPlans((data || []).filter((p: Plan) => p.is_active));
        setLoading(false);
      })
      .catch(() => {
        setLoadFailed(true);
        setLoading(false);
      });

    fetch("/api/pricing-config")
      .then((r) => r.json())
      .then((cfg) => cfg && setPricingConfig(cfg))
      .catch(() => {});
  }, [router]);

  // La formule choisie est enregistrée puis on passe par le récapitulatif —
  // le paiement lui-même ne se déclenche que depuis là (voir RecapClient).
  const handleSelectPlan = async (plan: ChooserPlan) => {
    setProcessingKey(plan.id);
    await patchSignupSession({ selectedPlan: plan });
    router.push("/auth/inscription/recap");
  };

  const planCta = (plan: ChooserPlan) =>
    Number(plan.price) === 0
      ? "Commencer gratuitement"
      : plan.trial_days > 0
      ? "Commencer l'essai gratuit"
      : `Payer ${formatEuros(Number(plan.price))} €${intervalLabel(plan.billing_interval)}`;

  if (loading) {
    return (
      <div className="w-full max-w-6xl mx-auto px-4 py-20 text-center">
        <LoaderDots size="md" />
        <p className="text-gray-500 mt-4">Chargement des plans...</p>
      </div>
    );
  }

  return (
    <div className="w-full bg-[var(--greek-cream)] py-12">
      <div className="max-w-5xl mx-auto px-4">
        <div className="text-center mb-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--greek-blue)] font-bold mb-2">
            Choisir votre formule
          </h1>
        </div>

        {loadFailed && (
          <p className="text-center text-red-600 text-sm mb-6">Les formules n&apos;ont pas pu être chargées. Rechargez la page.</p>
        )}

        <PlanChooser
          plans={plans}
          onChoosePlan={handleSelectPlan}
          planCta={planCta}
          processingKey={processingKey}
          labels={pricingConfig}
        />

        <div className="text-center mt-8">
          <GlassButton onClick={() => router.push(backTo)} variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4" /> Retour à l&apos;inscription
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
