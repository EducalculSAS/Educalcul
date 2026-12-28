"use client";

import { useState } from "react";
import { Copy, Users } from "lucide-react";
import CheckMark from "@/components/ui/CheckMark";
import Emblem3D from "@/components/Emblem3D";
import SectionTitle from "@/components/SectionTitle";
import LoaderDots from "@/components/LoaderDots";
import GlassButton from "@/components/ui/GlassButton";
import { useToast } from "@/components/Toast";
import { copyText } from "@/lib/copyText";
import type { ReferralCodeWithUses } from "@/components/parent/SubscriptionClient";

export default function ReferralSection({ referral: myReferralCode }: { referral: ReferralCodeWithUses | null }) {
  const { error: toastError } = useToast();
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    if (!myReferralCode?.code) return;
    if (!(await copyText(myReferralCode.code))) { toastError("Copie impossible : sélectionnez le code et copiez-le à la main."); return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid md:grid-cols-2 gap-6 mt-8">
      {/* Mon code */}
      <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-6">
        <SectionTitle emblem="gift">Mon code de parrainage</SectionTitle>
        <p className="text-sm text-gray-500 mb-4">Partagez ce code : votre filleul a une semaine gratuite en plus de son essai, et vous gagnez une semaine gratuite dès son premier paiement.</p>
        {myReferralCode ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 bg-[var(--greek-cream)] rounded-xl px-3 py-3 sm:px-4 sm:py-4 border border-[rgba(197,161,72,0.25)]">
              <span className="flex-1 min-w-0 font-mono font-bold text-xl sm:text-2xl tracking-[0.15em] sm:tracking-[0.25em] text-[var(--greek-blue)] truncate">
                {myReferralCode.code}
              </span>
              <GlassButton onClick={copyCode} variant="navy" size="sm" className="shrink-0">
                {copied ? <CheckMark className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copié" : "Copier"}
              </GlassButton>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="flex items-center gap-1.5 text-gray-500">
                <Users className="w-4 h-4 flex-shrink-0" />
                <span className="font-bold text-gray-800">{myReferralCode.current_uses ?? 0}</span> filleul{(myReferralCode.current_uses ?? 0) !== 1 ? "s" : ""}
              </span>
              <span className="bg-green-50 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full border border-green-200 whitespace-nowrap">
                1 semaine offerte à chaque filleul
              </span>
            </div>
          </div>
        ) : (
          <div className="flex justify-center py-6"><LoaderDots /></div>
        )}
      </div>

      {/* Filleuls */}
      <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-6">
        <SectionTitle emblem="family">Mes filleuls</SectionTitle>
        <p className="text-sm text-gray-500 mb-4">Personnes qui ont utilisé votre code.</p>
        {!myReferralCode ? (
          <div className="flex justify-center py-6"><LoaderDots /></div>
        ) : (myReferralCode.uses?.length ?? 0) === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Emblem3D kind="family" size={72} className="mx-auto mb-3" />
            <p className="text-sm">Personne n&apos;a encore utilisé votre code.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {(myReferralCode.uses ?? []).map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-3 py-2 border-b border-[rgba(197,161,72,0.25)] last:border-0">
                <div>
                  <p className="font-semibold text-gray-800 text-sm">
                    {u.users?.first_name || u.users?.last_name
                      ? `${u.users.first_name ?? ""} ${u.users.last_name ?? ""}`.trim()
                      : u.users?.email ?? "Utilisateur"}
                  </p>
                  {u.users?.email && (u.users.first_name || u.users.last_name) && (
                    <p className="text-xs text-gray-400">{u.users.email}</p>
                  )}
                </div>
                <span className="text-xs text-gray-400 shrink-0">
                  {u.used_at ? new Date(u.used_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" }) : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
