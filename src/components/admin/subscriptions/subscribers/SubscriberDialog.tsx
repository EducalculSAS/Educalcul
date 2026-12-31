"use client";

import { formatEuros } from "@/lib/seo/pricing";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import AppLink from "@/components/AppLink";
import { useConfirm } from "@/components/ConfirmDialog";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassDialog from "@/components/ui/GlassDialog";
import { FIELD, LABEL, frDay } from "../shared";
import { sortPlans, type AdminPlan } from "../types";
import StateBadge from "./StateBadge";
import type { Row } from "./subscriberList";
import type { SubscriberActions } from "./useSubscribers";

/** Fiche d'un abonnement : détail, temps offert, changement de formule. */
export default function SubscriberDialog({ row, plans, actions, onClose }: { row: Row; plans: AdminPlan[]; actions: SubscriberActions; onClose: () => void }) {
  const confirm = useConfirm();
  const [planId, setPlanId] = useState(row.plan_id);
  const [days, setDays] = useState("");
  const [extra, setExtra] = useState("30");
  const chosen = plans.find((p) => String(p.id) === String(planId));
  const running = !!row.stripe_subscription_id && ["active", "trialing", "past_due"].includes(row.status ?? "");

  const info: [string, string][] = [
    ["Formule", row.plan?.name ?? `inconnue (${row.plan_id})`],
    ["Depuis le", frDay(row.created_at)],
    ["Période", `du ${frDay(row.current_period_start)} au ${frDay(row.current_period_end)}`],
    ["Paiement", row.stripe_subscription_id ? (row.has_paid ? "Stripe, déjà payé" : "Stripe, aucun paiement enregistré") : "Sans Stripe"],
    ["Résiliation", row.cancel_at_period_end ? "Prévue à la fin de la période" : "Non"],
    ["Accès à la formule", row.access ? "Oui" : "Non (droits gratuits)"],
    ["Enfants", String(row.children)],
  ];

  const bill = async () => {
    if (!(await confirm(`Créer un vrai abonnement Stripe « ${chosen?.name} » pour ${row.name} ? Sa carte sera débitée de ${formatEuros(Number(chosen?.price))} €.`))) return;
    onClose();
    void actions.bill(row, planId);
  };

  return (
    <GlassDialog title={row.name} onClose={onClose} wide>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
          <StateBadge state={row.state} />
          <span className="break-all">{row.user?.email}</span>
          {row.user && <AppLink href={`/admin/users/detail?id=${row.user.id}`} className="inline-flex items-center gap-1 font-semibold text-[var(--greek-blue)] underline">Fiche du compte <ExternalLink size={13} /></AppLink>}
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {info.map(([k, v]) => <div key={k}><dt className="text-xs text-gray-500">{k}</dt><dd className="text-sm font-semibold text-gray-800">{v}</dd></div>)}
        </dl>

        {row.user && (
          <>
            <div className="border-t border-[rgba(197,161,72,0.25)] pt-4">
              <p className={LABEL}>Offrir du temps (jours)</p>
              <div className="flex gap-2">
                <input type="number" value={extra} onChange={(e) => setExtra(e.target.value)} className={FIELD} aria-label="Jours à ajouter" />
                <GlassButton size="sm" variant="navy" disabled={!Number.isInteger(Number(extra)) || !Number(extra)} onClick={() => { onClose(); void actions.addTime(row, Number(extra)); }}>Appliquer</GlassButton>
              </div>
              <p className="text-xs text-gray-400 mt-1">Un nombre négatif retire des jours (impossible avec un abonnement Stripe en cours).</p>
            </div>
            <div className="border-t border-[rgba(197,161,72,0.25)] pt-4 space-y-3">
              <p className={LABEL}>Changer de formule</p>
              <div className="flex flex-wrap gap-2" data-glass-alone="">
                {sortPlans(plans).map((p) => <GlassChoice key={p.id} tone={String(planId) === String(p.id) ? "on" : "idle"} onClick={() => setPlanId(p.id)} className="px-3 py-1.5 text-xs">{p.name}</GlassChoice>)}
              </div>
              <input type="number" min="1" value={days} onChange={(e) => setDays(e.target.value)} className={FIELD} placeholder="Durée offerte en jours (vide = durée de la formule)" aria-label="Durée offerte en jours" />
              {running && <p className="text-xs text-amber-700">Abonnement Stripe en cours : une formule ne peut pas lui être offerte, résiliez-le d&apos;abord.</p>}
              <div className="flex flex-wrap gap-2" data-glass-alone="">
                <GlassButton size="sm" variant="navy" disabled={running || !chosen} onClick={() => { onClose(); void actions.offer(row, planId, Number(days) > 0 ? Number(days) : null); }}>Offrir sans paiement</GlassButton>
                {row.user.role === "parent" && <GlassButton size="sm" variant="outline" disabled={!chosen} onClick={() => void bill()}>Facturer via Stripe</GlassButton>}
              </div>
            </div>
          </>
        )}
      </div>
    </GlassDialog>
  );
}
