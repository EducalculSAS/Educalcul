"use client";

import { useState } from "react";
import GlassDialog from "@/components/ui/GlassDialog";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassSwitch from "@/components/ui/GlassSwitch";
import { PRESETS } from "@/lib/access/presets";
import { FIELD, LABEL } from "../shared";
import { sortPlans, type AdminPlan, type Notify } from "../types";
import type { PlansApi } from "../usePlans";
import type { PricingApi } from "../usePricing";
import CosmeticsPicker from "./CosmeticsPicker";
import PeriodField from "./PeriodField";
import { customPeriod, formToPayload, planToForm, startRulesFrom, type PlanForm } from "./planForm";

/** Créer ou modifier une formule (nom, prix, durée, essai, cosmétiques). */
export default function PlanDialog({ editing, plans, pricing, notify, onClose }: {
  editing: AdminPlan | null;
  plans: PlansApi;
  pricing: PricingApi;
  notify: Notify;
  onClose: () => void;
}) {
  const [form, setForm] = useState<PlanForm>(() => planToForm(editing, (plans.plans.length + 1) * 10));
  const [start, setStart] = useState(`preset:${PRESETS[0].id}`);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<PlanForm>) => setForm((f) => ({ ...f, ...patch }));
  const starts = [
    ...PRESETS.map((p) => ({ id: `preset:${p.id}`, label: p.label, rules: p.rules })),
    ...sortPlans(plans.plans).map((p) => ({ id: `plan:${p.id}`, label: `Comme ${p.name}`, rules: startRulesFrom(p) })),
  ];

  const submit = async () => {
    if (!form.name.trim() || form.price === "" || !(Number(form.price) >= 0)) return notify("error", "Indiquez un nom et un prix.");
    const custom = customPeriod(form);
    if (custom && "error" in custom) return notify("error", custom.error);
    setBusy(true);
    if (custom && !(await pricing.addPeriod(custom))) return setBusy(false);
    const rules = starts.find((s) => s.id === start)!.rules;
    const payload = formToPayload(form, editing, custom?.id ?? form.billing_interval, rules);
    // Modification : affichage instantané (retour en arrière si refus). Création : l'identifiant vient du serveur.
    if (editing) {
      onClose();
      await plans.save(editing, payload);
    } else if (await plans.save(null, payload)) onClose();
    else setBusy(false);
  };

  return (
    <GlassDialog
      title={editing ? `Modifier ${editing.name}` : "Nouvelle formule"}
      onClose={onClose}
      wide
      footer={<>
        <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
        <GlassButton size="sm" variant="navy" onClick={submit} disabled={busy}>{editing ? "Enregistrer" : "Créer la formule"}</GlassButton>
      </>}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="sm:col-span-2"><span className={LABEL}>Nom (les durées d&apos;une même formule : « Solo - 1 mois », « Solo - 1 an »)</span>
            <input value={form.name} onChange={(e) => set({ name: e.target.value })} className={FIELD} /></label>
          <label><span className={LABEL}>Prix (€)</span>
            <input type="number" step="0.01" min="0" value={form.price} onChange={(e) => set({ price: e.target.value })} className={FIELD} /></label>
          <PeriodField form={form} set={set} periods={pricing.config.periods} />
          <label className="sm:col-span-2"><span className={LABEL}>Description (visible des clients)</span>
            <textarea rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} className={`${FIELD} resize-none`} /></label>
          <label><span className={LABEL}>Essai gratuit (jours)</span>
            <input type="number" min="0" value={form.trial_days} placeholder="0" onChange={(e) => set({ trial_days: e.target.value })} className={FIELD} /></label>
          <label><span className={LABEL}>Badge promo</span>
            <input value={form.promo_description} placeholder="ex. 2 mois offerts" onChange={(e) => set({ promo_description: e.target.value })} className={FIELD} /></label>
          <label><span className={LABEL}>Ordre d&apos;affichage</span>
            <input type="number" min="0" value={form.sort_order} onChange={(e) => set({ sort_order: e.target.value })} className={FIELD} /></label>
          <div className="flex items-center gap-3">
            <GlassSwitch checked={form.is_active} onChange={(is_active) => set({ is_active })} label="Visible des clients" />
            <span className="text-sm font-semibold text-gray-700">Visible des clients</span>
          </div>
        </div>
        {!editing && (
          <div>
            <p className={LABEL}>Droits de départ (modifiables ensuite dans « Restrictions »)</p>
            <div className="flex flex-wrap gap-2" data-glass-alone="">
              {starts.map((s) => <GlassChoice key={s.id} tone={start === s.id ? "on" : "idle"} onClick={() => setStart(s.id)} className="px-3 py-1.5 text-xs">{s.label}</GlassChoice>)}
            </div>
          </div>
        )}
        <CosmeticsPicker form={form} set={set} />
      </div>
    </GlassDialog>
  );
}
