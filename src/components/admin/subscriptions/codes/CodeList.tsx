"use client";

import { Copy, Edit, Power, Trash2 } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import GlassMenu from "@/components/ui/GlassMenu";
import ProgressiveList from "@/components/ui/ProgressiveList";
import { copyText } from "@/lib/copyText";
import { frDay } from "../shared";
import type { Notify, ReferralCode } from "../types";
import { discountText, isExpired } from "./codeText";
import type { CodesApi } from "./useCodes";

export default function CodeList({ items, referral, codes, notify, onEdit }: {
  items: ReferralCode[];
  referral: boolean;
  codes: CodesApi;
  notify: Notify;
  onEdit: (code: ReferralCode) => void;
}) {
  if (!items.length) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Emblem3D kind={referral ? "gift" : "tag"} size={72} className="mx-auto mb-3" />
        <p>{referral ? "Aucun code de parrainage : ils sont créés à la première visite de la page abonnement." : "Aucun code promo"}</p>
      </div>
    );
  }
  const copy = async (code: string) => {
    if (await copyText(code)) notify("success", "Code copié");
    else notify("error", "Copie impossible : copiez le code à la main.");
  };

  return (
    <ul className="divide-y divide-[rgba(197,161,72,0.2)]">
      <ProgressiveList key={String(referral)} items={items}>
        {(c) => (
          <li key={c.id} className={`flex items-center gap-3 py-3 ${c.is_active ? "" : "opacity-60"}`}>
            <div className="min-w-0 flex-1">
              <p className="font-mono font-bold text-[var(--greek-blue)] tracking-wider truncate">{c.code}</p>
              <p className="text-xs text-gray-500">
                {referral ? `${c.owner?.first_name ?? ""} ${c.owner?.last_name ?? ""} · ${c.owner?.email ?? ""}` : [discountText(c), c.description].filter(Boolean).join(" · ")}
              </p>
              <p className="text-xs text-gray-500">
                {c.current_uses}{c.max_uses ? ` / ${c.max_uses}` : ""} {referral ? "filleul(s)" : "utilisation(s)"} · {c.valid_until ? `jusqu'au ${frDay(c.valid_until)}` : "sans limite de date"}
              </p>
            </div>
            <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-bold ${!c.is_active || isExpired(c) ? "bg-gray-100 text-gray-500" : "bg-green-100 text-green-700"}`}>
              {!c.is_active ? "Suspendu" : isExpired(c) ? "Expiré" : "Actif"}
            </span>
            <GlassMenu
              label={`Actions du code ${c.code}`}
              items={[
                { label: "Copier", icon: Copy, onSelect: () => void copy(c.code) },
                { label: "Modifier", icon: Edit, onSelect: () => onEdit(c) },
                { label: c.is_active ? "Suspendre" : "Réactiver", icon: Power, onSelect: () => void codes.toggle(c) },
                !referral && { label: "Supprimer", icon: Trash2, danger: true, onSelect: () => void codes.remove(c) },
              ]}
            />
          </li>
        )}
      </ProgressiveList>
    </ul>
  );
}
