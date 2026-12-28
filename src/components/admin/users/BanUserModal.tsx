"use client";

import { useState } from "react";
import { Ban } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import { inputCls, labelCls } from "./formStyles";
import type { User } from "./types";

/** Bannir un compte, ou le réactiver s'il est inactif. */
export default function BanUserModal({ user, onClose, onStatus }: { user: User; onClose: () => void; onStatus: (status: User["status"]) => void }) {
  const [reason, setReason] = useState("");
  const [days, setDays] = useState<number | null>(null);
  const isBanned = user.status === "inactive";

  // Affichage immédiat ; l'ancien statut revient si le serveur refuse.
  const confirm = async () => {
    onStatus(isBanned ? "active" : "inactive");
    onClose();
    const res = await fetch(`/api/admin/user-detail?id=${user.id}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: isBanned ? "unban" : "ban", payload: { reason, banDays: days } }),
    }).catch(() => null);
    if (res?.ok) return;
    onStatus(user.status);
    alert((await res?.json().catch(() => null))?.error || "Erreur");
  };

  return (
    <GlassDialog
      title={isBanned ? "Réactiver le compte" : "Bannir l'utilisateur"}
      onClose={onClose}
      footer={
        <>
          <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
          <GlassButton size="sm" variant={isBanned ? "outline" : "danger"} onClick={confirm}>
            <Ban size={15} />{isBanned ? "Réactiver" : "Bannir"}
          </GlassButton>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          {isBanned
            ? `Réactiver le compte de ${user.first_name} ${user.last_name} ?`
            : `Suspendre le compte de ${user.first_name} ${user.last_name}. L'utilisateur recevra une notification.`}
        </p>
        {user.status === "active" && (
          <>
            <div>
              <label className={labelCls}>Durée du bannissement</label>
              <select value={days || ""} onChange={e => setDays(e.target.value ? parseInt(e.target.value) : null)} className={inputCls}>
                <option value="">Permanente</option>
                <option value="1">1 jour</option>
                <option value="7">7 jours</option>
                <option value="30">30 jours</option>
                <option value="90">90 jours</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Raison (optionnel)</label>
              <textarea value={reason} onChange={e => setReason(e.target.value)} className={inputCls + " h-20 resize-none"} placeholder="Expliquez la raison..." />
            </div>
          </>
        )}
      </div>
    </GlassDialog>
  );
}
