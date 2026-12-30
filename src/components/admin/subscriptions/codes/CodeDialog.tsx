"use client";

import { useState } from "react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import GlassSwitch from "@/components/ui/GlassSwitch";
import { REFERRAL_BONUS_DAYS } from "@/lib/referralBonus";
import { FIELD, LABEL } from "../shared";
import type { ReferralCode } from "../types";
import type { CodesApi } from "./useCodes";

export default function CodeDialog({ editing, codes, onClose }: { editing: ReferralCode | null; codes: CodesApi; onClose: () => void }) {
  const referral = !!editing?.owner;
  const [form, setForm] = useState({
    code: editing?.code ?? "",
    description: editing?.description ?? "",
    percent: String(editing?.discount_type === "percent" || !editing ? (editing?.discount_value ?? 10) : ""),
    max_uses: editing?.max_uses ? String(editing.max_uses) : "",
    valid_until: editing?.valid_until?.slice(0, 10) ?? "",
    is_active: editing?.is_active ?? true,
  });
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const percent = Number(form.percent);
  const valid = referral || (percent > 0 && percent <= 90);

  const submit = async () => {
    const payload = {
      ...(form.code.trim() ? { code: form.code.trim().toUpperCase() } : {}),
      description: form.description,
      ...(referral ? {} : { discount_type: "percent" as const, discount_value: percent }),
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      valid_until: form.valid_until || null,
      is_active: form.is_active,
    };
    if (editing) {
      onClose();
      await codes.save(editing, payload);
      return;
    }
    setBusy(true);
    if (await codes.save(null, payload)) onClose();
    else setBusy(false);
  };

  return (
    <GlassDialog
      title={editing ? `Code ${editing.code}` : "Nouveau code promo"}
      onClose={onClose}
      footer={<>
        <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
        <GlassButton size="sm" variant="navy" disabled={busy || !valid} onClick={submit}>{editing ? "Enregistrer" : "Créer le code"}</GlassButton>
      </>}
    >
      <div className="space-y-3">
        <label className="block"><span className={LABEL}>Code (créé automatiquement si vide)</span>
          <input value={form.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} className={`${FIELD} font-mono tracking-wider`} placeholder="BIENVENUE20" /></label>
        <label className="block"><span className={LABEL}>Description interne</span>
          <input value={form.description} onChange={(e) => set({ description: e.target.value })} className={FIELD} /></label>
        {referral ? (
          <p className="text-sm text-gray-600">Code de parrainage : le filleul reçoit {REFERRAL_BONUS_DAYS} jours offerts. Aucune remise de prix n&apos;est appliquée à ce type de code.</p>
        ) : (
          <label className="block"><span className={LABEL}>Remise sur le prix (%, 90 au plus)</span>
            <input type="number" min="1" max="90" value={form.percent} onChange={(e) => set({ percent: e.target.value })} className={FIELD} />
            {editing && editing.discount_type !== "percent" && <span className="text-xs text-red-600">Ancienne remise sans effet au paiement : indiquez un pourcentage.</span>}</label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label><span className={LABEL}>Limite d&apos;utilisations</span>
            <input type="number" min="1" value={form.max_uses} onChange={(e) => set({ max_uses: e.target.value })} className={FIELD} placeholder="Illimité" /></label>
          <label><span className={LABEL}>Expire le</span>
            <input type="date" value={form.valid_until} onChange={(e) => set({ valid_until: e.target.value })} className={FIELD} /></label>
        </div>
        <div className="flex items-center gap-3">
          <GlassSwitch checked={form.is_active} onChange={(is_active) => set({ is_active })} label="Code actif" />
          <span className="text-sm font-semibold text-gray-700">Code actif</span>
        </div>
      </div>
    </GlassDialog>
  );
}
