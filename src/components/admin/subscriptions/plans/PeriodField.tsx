"use client";

import { MAX_PERIOD_MONTHS, ONE_TIME, defaultPeriodLabel, isValidPeriodId, type BillingPeriod } from "@/lib/billingPeriods";
import { FIELD, LABEL } from "../shared";
import { CUSTOM_PERIOD, type PlanForm } from "./planForm";

const every = (months: number) =>
  months === 1 ? "tous les mois" : months === 12 ? "tous les ans" : months % 12 === 0 ? `tous les ${months / 12} ans` : `tous les ${months} mois`;

export default function PeriodField({ form, set, periods }: { form: PlanForm; set: (patch: Partial<PlanForm>) => void; periods: BillingPeriod[] }) {
  const hidden = isValidPeriodId(form.billing_interval) && !periods.some((p) => p.id === form.billing_interval);
  return (
    <div>
      <label className={LABEL} htmlFor="plan-period">Facturation</label>
      <select id="plan-period" value={form.billing_interval} onChange={(e) => set({ billing_interval: e.target.value })} className={FIELD}>
        {periods.map((p) => <option key={p.id} value={p.id}>{p.label} ({every(p.months)})</option>)}
        {hidden && <option value={form.billing_interval}>{defaultPeriodLabel(form.billing_interval)} (période masquée)</option>}
        <option value={ONE_TIME}>Paiement unique</option>
        <option value={CUSTOM_PERIOD}>Autre durée…</option>
      </select>
      {form.billing_interval === CUSTOM_PERIOD && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input type="number" min="1" max={MAX_PERIOD_MONTHS} value={form.custom_months} onChange={(e) => set({ custom_months: e.target.value })} className={FIELD} aria-label="Durée en mois" />
          <input type="text" maxLength={40} value={form.custom_label} onChange={(e) => set({ custom_label: e.target.value })} className={FIELD} placeholder="Nom (ex. Bimestriel)" aria-label="Nom de la période" />
          <p className="col-span-2 text-xs text-gray-400">1 à {MAX_PERIOD_MONTHS} mois. La période est ajoutée aux onglets proposés aux clients.</p>
        </div>
      )}
    </div>
  );
}
