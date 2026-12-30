"use client";

import { useState } from "react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import { ruleValueText } from "@/lib/access/describe";
import { changedFields } from "@/lib/access/presets";
import { rulesFromPlan } from "@/lib/access/rules";
import type { RuleDrafts } from "./useRuleDrafts";

/** Barre collante, puis récapitulatif des changements avant d'enregistrer. */
export default function SaveRules({ drafts, counts }: { drafts: RuleDrafts; counts: Map<string, number> }) {
  const [open, setOpen] = useState(false);
  const { changed } = drafts;
  if (!changed.length) return null;
  const affected = changed.reduce((n, p) => n + (counts.get(String(p.id)) ?? 0), 0);
  const includesFree = changed.some((p) => Number(p.price) === 0);

  return (
    <>
      <div className="sticky bottom-3 z-30 flex justify-center">
        <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-3 rounded-2xl shadow-xl bg-white border border-[var(--greek-gold)]">
          <span className="text-sm font-semibold text-[var(--greek-blue)]">{changed.length} formule{changed.length > 1 ? "s" : ""} à enregistrer</span>
          <GlassButton size="sm" variant="ghost" onClick={drafts.discard}>Annuler</GlassButton>
          <GlassButton size="sm" variant="navy" onClick={() => setOpen(true)}>Vérifier et enregistrer</GlassButton>
        </div>
      </div>
      {open && (
        <GlassDialog
          title="Appliquer ces changements ?"
          onClose={() => setOpen(false)}
          footer={<>
            <GlassButton size="sm" variant="ghost" onClick={() => setOpen(false)}>Retour</GlassButton>
            <GlassButton size="sm" variant="navy" onClick={() => { setOpen(false); void drafts.save(); }}>Enregistrer</GlassButton>
          </>}
        >
          <p className="text-sm text-gray-600 mb-3">
            Effet immédiat pour {affected} abonné{affected > 1 ? "s" : ""}{includesFree ? " et tous les comptes sans abonnement" : ""}.
          </p>
          <div className="space-y-3">
            {changed.map((plan) => {
              const before = rulesFromPlan(plan);
              const after = drafts.rulesOf(plan);
              return (
                <div key={plan.id}>
                  <p className="font-bold text-sm text-[var(--greek-blue)]">{plan.name}</p>
                  <ul className="text-sm text-gray-700">
                    {changedFields(before, after).map((f) => <li key={f.key}>{f.label} : {ruleValueText(f, before[f.key])} → <strong>{ruleValueText(f, after[f.key])}</strong></li>)}
                  </ul>
                </div>
              );
            })}
          </div>
        </GlassDialog>
      )}
    </>
  );
}
