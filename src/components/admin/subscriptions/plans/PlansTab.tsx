"use client";

import { formatEuros } from "@/lib/seo/pricing";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Edit, Eye, EyeOff, GripVertical, Lock, Plus, Trash2 } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassMenu from "@/components/ui/GlassMenu";
import { describeRules } from "@/lib/access/describe";
import { rulesFromPlan } from "@/lib/access/rules";
import { periodSuffix, ONE_TIME } from "@/lib/billingPeriods";
import { groupPlans } from "@/lib/planGroups";
import { CARD, SECTION_TITLE } from "../shared";
import { sortPlans, type AdminPlan, type Notify } from "../types";
import type { PlansApi } from "../usePlans";
import type { PricingApi } from "../usePricing";
import PlanDialog from "./PlanDialog";

/** Une carte par formule (Découverte, Solo, Family), ses durées dedans. */
export default function PlansTab({ plans, pricing, notify, counts, onShowSubscribers, onShowRules }: {
  plans: PlansApi;
  pricing: PricingApi;
  notify: Notify;
  counts: Map<string, number>;
  onShowSubscribers: (planIds: string[]) => void;
  onShowRules: (family: string) => void;
}) {
  const [dialog, setDialog] = useState<{ plan: AdminPlan | null } | null>(null);
  const dragged = useRef<string | null>(null);
  const ordered = sortPlans(plans.plans);
  const groups = groupPlans(ordered);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">Glissez une durée (ou utilisez son menu) pour changer l&apos;ordre d&apos;affichage.</p>
        <GlassButton size="sm" variant="navy" onClick={() => setDialog({ plan: null })}><Plus size={18} /><span>Nouvelle formule</span></GlassButton>
      </div>
      {groups.length === 0 && (
        <div className="text-center py-16 text-gray-400"><Emblem3D kind="card" size={72} className="mx-auto mb-3" /><p>Aucune formule</p></div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {groups.map((g) => (
          <section key={g.key} className={CARD}>
            <h2 className={SECTION_TITLE}><Emblem3D kind={Number(g.plans[0].price) > 0 ? "crown" : "gift"} size={28} float={false} />{g.name}</h2>
            <p className="text-sm text-gray-500 mt-1">{describeRules(rulesFromPlan(g.plans[0]))[0]}</p>
            <ul className="mt-3 divide-y divide-[rgba(197,161,72,0.2)]">
              {g.plans.map((plan) => {
                const at = ordered.findIndex((p) => p.id === plan.id);
                const n = counts.get(String(plan.id)) ?? 0;
                return (
                  <li
                    key={plan.id}
                    draggable
                    onDragStart={() => { dragged.current = plan.id; }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => { if (dragged.current) plans.moveTo(dragged.current, plan.id); dragged.current = null; }}
                    className={`flex items-center gap-2 py-3 ${plan.is_active ? "" : "opacity-60"}`}
                  >
                    <GripVertical className="w-4 h-4 text-gray-300 shrink-0 cursor-grab" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-800 truncate">{plan.name}</p>
                      <p className="text-xs text-gray-500">
                        <span className="font-bold text-gray-700">{formatEuros(Number(plan.price))} €</span> {plan.billing_interval === ONE_TIME ? "unique" : periodSuffix(plan.billing_interval)}
                        {plan.trial_days ? ` · essai ${plan.trial_days} j` : ""}{plan.promo_description ? ` · ${plan.promo_description}` : ""}{plan.is_active ? "" : " · masquée"}
                      </p>
                    </div>
                    <GlassChoice onClick={() => onShowSubscribers([plan.id])} className="px-3 py-1.5 text-xs shrink-0">{n} abonné{n > 1 ? "s" : ""}</GlassChoice>
                    <GlassMenu
                      label={`Actions de la formule ${plan.name}`}
                      items={[
                        { label: "Modifier", icon: Edit, onSelect: () => setDialog({ plan }) },
                        { label: "Régler les restrictions", icon: Lock, onSelect: () => onShowRules(g.key) },
                        { label: "Dupliquer (masquée)", icon: Copy, onSelect: () => void plans.duplicate(plan) },
                        at > 0 && { label: "Monter", icon: ArrowUp, onSelect: () => plans.moveTo(plan.id, ordered[at - 1].id) },
                        at < ordered.length - 1 && { label: "Descendre", icon: ArrowDown, onSelect: () => plans.moveTo(plan.id, ordered[at + 1].id) },
                        { label: plan.is_active ? "Masquer aux clients" : "Afficher aux clients", icon: plan.is_active ? EyeOff : Eye, onSelect: () => plans.toggleVisible(plan.id) },
                        { label: "Supprimer", icon: Trash2, danger: true, onSelect: () => void plans.remove(plan) },
                      ]}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      {dialog && <PlanDialog editing={dialog.plan} plans={plans} pricing={pricing} notify={notify} onClose={() => setDialog(null)} />}
    </div>
  );
}
