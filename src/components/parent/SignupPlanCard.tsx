"use client";

import { useState } from "react";
import CheckMark from "@/components/ui/CheckMark";
import GlassButton from "@/components/ui/GlassButton";
import CgvConsent from "@/components/parent/CgvConsent";
import { periodSuffix } from "@/lib/billingPeriods";
import type { SubscriptionPlan } from "@/components/parent/SubscriptionClient";

/** Fin d'inscription : la formule choisie, l'accord CGV et le bouton de paiement. */
export default function SignupPlanCard({ plan, trialEligible, processing, onCancel, onPay }: {
  plan: SubscriptionPlan;
  trialEligible: boolean;
  processing: boolean;
  onCancel: () => void;
  onPay: (acceptCgv: boolean) => void;
}) {
  const [acceptCgv, setAcceptCgv] = useState(false);

  return (
    <div className="max-w-2xl mx-auto mb-12">
      <div className="bg-white rounded-xl shadow-sm border border-[var(--greek-gold)] ring-2 ring-[var(--greek-gold)] p-8">
        <h3 className="text-2xl font-bold text-gray-800 mb-2">{plan.name}</h3>
        {plan.description && <p className="text-gray-500 mb-6">{plan.description}</p>}
        <div className="text-4xl font-bold text-[var(--greek-blue)] mb-6">
          {plan.price === 0 ? "Gratuit" : `${plan.price}€`}
          {plan.price > 0 && <span className="text-sm text-gray-500 font-normal"> {periodSuffix(plan.billing_interval)}</span>}
        </div>
        {trialEligible && plan.trial_days > 0 && (
          <p className="text-sm text-green-600 font-medium mb-6 bg-green-50 px-4 py-2 rounded-lg">
            {plan.trial_days} jours d&apos;essai gratuit
          </p>
        )}
        <ul className="space-y-3 mb-8">
          {(Array.isArray(plan.features) ? plan.features : []).map((feature, idx) => (
            <li key={idx} className="flex items-start text-gray-600">
              <CheckMark className="w-5 h-5 mr-3 mt-0.5 flex-shrink-0" />
              {feature}
            </li>
          ))}
        </ul>
        {Number(plan.price) > 0 && <div className="mb-4"><CgvConsent checked={acceptCgv} onChange={setAcceptCgv} /></div>}
        <div className="grid grid-cols-2 gap-4">
          <GlassButton onClick={onCancel} variant="outline" fullWidth>
            Annuler
          </GlassButton>
          <GlassButton
            onClick={() => onPay(acceptCgv)}
            variant="navy"
            fullWidth
            disabled={processing || (Number(plan.price) > 0 && !acceptCgv)}
          >
            {processing ? "Chargement..." : "Payer"}
          </GlassButton>
        </div>
      </div>
    </div>
  );
}
