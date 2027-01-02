"use client";

import CrossMark from "@/components/ui/CrossMark";
import { ArrowRight, Sparkles } from "lucide-react";
import CheckMark from "@/components/ui/CheckMark";
import GlassDialog from "@/components/ui/GlassDialog";
import SignupButton from "@/components/public/SignupButton";
import type { Plan } from "@/lib/plans";
import { FEATURE_ROWS, featureValue, intervalLabel } from "@/lib/planFeatures";
import { formatEuros } from "@/lib/seo/pricing";

/** Détail d'une formule (« Voir les détails ») : la fenêtre du site, qui défile sur un petit écran. */
export default function PlanDialog({ plan, onClose, signupsOpen }: { plan: Plan; onClose: () => void; signupsOpen: boolean }) {
  const free = Number(plan.price) === 0;
  return (
    <GlassDialog
      title={plan.name}
      onClose={onClose}
      footer={
        <SignupButton open={signupsOpen} variant="gold" fullWidth className="font-[family-name:var(--font-display)] font-bold text-sm">
          <span className="inline-flex items-center gap-2">
            {free ? "Commencer gratuitement" : "Choisir cette formule"}
            <ArrowRight className="w-4 h-4" />
          </span>
        </SignupButton>
      }
    >
      {plan.promo_description && (
        <p className="inline-flex items-center gap-1 text-xs font-bold text-[var(--greek-gold-text)]">
          <Sparkles className="w-3 h-3" /> {plan.promo_description}
        </p>
      )}
      {plan.description && <p className="text-sm text-gray-500">{plan.description}</p>}
      <p className="my-3 text-center text-[var(--greek-blue)]">
        <span className="font-[family-name:var(--font-display)] text-4xl font-bold">{free ? "Gratuit" : `${formatEuros(Number(plan.price))} €`}</span>
        {!free && <span className="text-sm text-gray-500 ml-1">{intervalLabel(plan.billing_interval)}</span>}
        {plan.trial_days > 0 && <span className="block text-xs font-semibold text-[var(--greek-gold-text)] mt-1">{plan.trial_days} jours d&apos;essai gratuit</span>}
      </p>
      <ul className="space-y-3">
        {FEATURE_ROWS.map((row) => {
          const { label, included } = featureValue(row.key, plan);
          return (
            <li key={row.key} className="flex items-center gap-3">
              {included ? <CheckMark className="w-3.5 h-3.5 flex-shrink-0" aria-label="Inclus" /> : <CrossMark className="w-3.5 h-3.5 flex-shrink-0 text-gray-300" aria-label="Non inclus" />}
              <span className={`text-sm flex-1 ${included ? "text-[var(--text-dark)]" : "text-gray-400"}`}>{row.label}</span>
              {included && label !== "Inclus" && <span className="text-xs font-semibold text-[var(--greek-gold-text)]">{label}</span>}
            </li>
          );
        })}
      </ul>
    </GlassDialog>
  );
}
