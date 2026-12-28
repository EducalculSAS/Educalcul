"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Loader2, Table } from "lucide-react";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassDialog from "@/components/ui/GlassDialog";
import type { User } from "./types";
import { downloadCSV, fetchLoginHistory, openPDF, type LoginEvent } from "./userExport";

export default function ExportUsersModal({ users, title, onClose }: { users: User[]; title: string; onClose: () => void }) {
  const isSingle = users.length === 1;
  const [loginHistory, setLoginHistory] = useState<LoginEvent[] | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const filename = isSingle
    ? `user_${users[0].first_name}_${users[0].last_name}_${new Date().toISOString().slice(0, 10)}`
    : `educalcul_users_${new Date().toISOString().slice(0, 10)}`;

  useEffect(() => {
    if (!isSingle) return;
    setLoadingHistory(true);
    fetchLoginHistory(users[0].id).then(h => {
      setLoginHistory(h);
      setLoadingHistory(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <GlassDialog title="Exporter" onClose={onClose}>
      <div className="space-y-3">
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm text-gray-500">{title}</p>
          {isSingle && (
            <span className="text-xs text-gray-400 flex items-center gap-1">
              {loadingHistory ? (
                <><Loader2 size={11} className="animate-spin" /> Chargement historique…</>
              ) : (
                <>{loginHistory?.length ?? 0} connexion{(loginHistory?.length ?? 0) > 1 ? "s" : ""}</>
              )}
            </span>
          )}
        </div>
        <GlassChoice
          disabled={isSingle && loadingHistory}
          onClick={() => { downloadCSV(users, `${filename}.csv`, loginHistory ?? undefined); onClose(); }} shape="row" className="w-full flex items-center gap-3 px-5 py-3.5">
          <div className="w-9 h-9 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
            <Table size={18} className="text-green-600" />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-800">Fichier CSV</p>
            <p className="text-xs text-gray-400">{isSingle ? "Profil + historique complet des connexions" : "Compatible Excel, Google Sheets"}</p>
          </div>
        </GlassChoice>
        <GlassChoice
          disabled={isSingle && loadingHistory}
          onClick={() => { openPDF(users, title, loginHistory ?? undefined); onClose(); }} shape="row" className="w-full flex items-center gap-3 px-5 py-3.5">
          <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center shrink-0">
            <FileText size={18} className="text-red-500" />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-800">Fichier PDF</p>
            <p className="text-xs text-gray-400">{isSingle ? "Fiche + tableau des connexions" : "Mise en page Educalcul avec logo"}</p>
          </div>
        </GlassChoice>
        <GlassChoice
          disabled={isSingle && loadingHistory}
          onClick={() => {
            downloadCSV(users, `${filename}.csv`, loginHistory ?? undefined);
            setTimeout(() => openPDF(users, title, loginHistory ?? undefined), 300);
            onClose();
          }} tone="on" shape="row" className="w-full flex items-center gap-3 px-5 py-3.5">
          <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <Download size={18} className="text-white" />
          </div>
          <div>
            <p className="font-semibold text-sm text-white">Télécharger les deux</p>
            <p className="text-xs text-white/60">CSV + PDF en une seule fois</p>
          </div>
        </GlassChoice>
      </div>
    </GlassDialog>
  );
}
