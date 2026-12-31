"use client";

import { formatEuros } from "@/lib/seo/pricing";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassRadio from "@/components/ui/GlassRadio";
import { periodUnit } from "@/lib/billingPeriods";
import { SCHOOL_LEVELS } from "@/lib/constants";
import { errMessage } from "@/lib/safeError";
import { inputCls, labelCls } from "./formStyles";
import type { PlanOption } from "./types";

export default function CreateUserModal({
  currentAuthId, plans, onClose, onCreated,
}: {
  currentAuthId: string;
  plans: PlanOption[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", role: "parent", status: "active", gradeLevel: SCHOOL_LEVELS[0].value, username: "", subscriptionPlanId: "", billingMode: "offert" });
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleFormSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = { userId: currentAuthId, firstName: form.firstName, lastName: form.lastName, email: form.email, role: form.role, status: form.status, gradeLevel: form.gradeLevel, password: form.password };
      if (form.role === "child") body.username = form.username;
      if (form.subscriptionPlanId) {
        body.subscriptionPlanId = form.subscriptionPlanId;
        body.billingMode = form.billingMode;
      }
      const res = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Erreur");
      if (result.appliedTo === "parent") alert(`Compte créé. La formule a été offerte au parent (${result.parentName}) et à tous ses enfants.`);
      onClose();
      onCreated();
    } catch (err: unknown) { alert(errMessage(err)); }
    finally { setSubmitting(false); }
  };

  // Pas GlassDialog ici : Échap et le clic à côté fermeraient la fenêtre et perdraient la saisie.
  return (
    <div className="fixed inset-0 z-[1060] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 modal-overlay">
      <div role="dialog" aria-modal="true" aria-label="Nouvel utilisateur" className="bg-white/90 backdrop-blur-[24px] backdrop-saturate-[1.4] rounded-2xl shadow-2xl w-full max-w-lg">
        <div className="sticky top-0 bg-white border-b border-[rgba(197,161,72,0.25)] px-8 py-5 flex items-center justify-between z-10 rounded-t-2xl">
          <h2 className="text-xl font-bold text-[var(--greek-blue)] font-[family-name:var(--font-display)]">Nouvel utilisateur</h2>
          <GlassCloseButton onClick={onClose} />
        </div>
        <form onSubmit={handleFormSubmit} className="p-8 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div><label className={labelCls}>Prénom</label><input required value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} className={inputCls} /></div>
            <div><label className={labelCls}>Nom</label><input required value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Email{form.role === "child" && " (facultatif)"}</label><input type="email" required={form.role !== "child"} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={inputCls} /></div>
          <div><label className={labelCls}>Mot de passe *</label>
            <div className="relative">
              <input
                type={showFormPassword ? "text" : "password"}
                required
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
                className={inputCls + " font-mono pr-10"}
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2">
                <GlassIconButton
                  icon={showFormPassword ? EyeOff : Eye}
                  color="navy"
                  size="sm"
                  onClick={() => setShowFormPassword(v => !v)}
                  aria-label={showFormPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                />
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className={labelCls}>Rôle</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className={inputCls}>
                <option value="parent">Parent</option><option value="child">Élève</option><option value="admin">Admin</option>
              </select>
            </div>
            <div><label className={labelCls}>Statut</label>
              <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className={inputCls}>
                <option value="active">Actif</option><option value="inactive">Inactif</option>
              </select>
            </div>
          </div>
          {form.role === "child" && (
            <div className="grid grid-cols-2 gap-4">
              <div><label className={labelCls}>Nom d&apos;utilisateur (élève)</label>
                <input required value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} className={inputCls} placeholder="ex: leo_dupont" />
              </div>
              <div><label className={labelCls}>Niveau scolaire</label>
                <select required value={form.gradeLevel} onChange={e => setForm({ ...form, gradeLevel: e.target.value })} className={inputCls}>
                  {SCHOOL_LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
            </div>
          )}

          {form.role !== "admin" && plans.length > 0 && (
            <div className="rounded-xl border border-[rgba(197,161,72,0.25)] bg-[rgba(197,161,72,0.06)] p-4 space-y-3">
              <div>
                <label className={labelCls}>Abonnement</label>
                <select
                  value={form.subscriptionPlanId}
                  onChange={e => setForm({ ...form, subscriptionPlanId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">Aucun (plan gratuit)</option>
                  {plans.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} : {formatEuros(Number(p.price))} € / {periodUnit(p.billing_interval)}
                    </option>
                  ))}
                </select>
                {form.role === "child" && (
                  <p className="text-xs text-gray-500 mt-1.5">
                    Un élève sans parent utilise son propre abonnement : ce choix lui donne l&apos;accès directement.
                  </p>
                )}
              </div>

              {form.subscriptionPlanId && (
                <div>
                  <label className={labelCls}>Facturation</label>
                  <div className="flex flex-col gap-2 mt-1">
                    <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                      <GlassRadio
                        name="billingMode"
                        value="offert"
                        checked={form.billingMode === "offert"}
                        onChange={e => setForm({ ...form, billingMode: e.target.value })}
                      />
                      <span>
                        <strong>Offert</strong>, accès immédiat, aucun paiement demandé.
                      </span>
                    </label>
                    <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                      <GlassRadio
                        name="billingMode"
                        value="stripe"
                        checked={form.billingMode === "stripe"}
                        onChange={e => setForm({ ...form, billingMode: e.target.value })}
                      />
                      <span>
                        <strong>Doit payer</strong>, le compte démarre en gratuit et devra souscrire lui-même.
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
            <GlassButton
              size="sm"
              variant="navy"
              disabled={submitting}
              onClick={() => handleFormSubmit()}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}Créer
            </GlassButton>
          </div>
        </form>
      </div>
    </div>
  );
}
