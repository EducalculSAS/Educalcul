"use client";

import { useCallback, useEffect, useState } from "react";
import { History, RotateCcw } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import Emblem3D from "@/components/Emblem3D";
import { useConfirm } from "@/components/ConfirmDialog";
import { formatDateTimeFr } from "@/lib/formatDate";
import { errMessage } from "@/lib/safeError";
import { trashDaysLeft } from "@/lib/trash";
import { VERSION_MAX_PER_ITEM, VERSION_RETENTION_DAYS, versionSizeLabel, type ContentVersion, type VersionKind } from "@/lib/versions";

const KIND_LABELS: Record<VersionKind, string> = { exercise: "l'exercice", quiz: "le quiz", course: "le cours" };

/**
 * Bouton « Historique » d'un éditeur (exercice, quiz ou cours déjà enregistré) : la fenêtre liste les versions d'avant chaque
 * modification (30 jours) et en remet une. L'état actuel est gardé à son tour : une restauration peut s'annuler.
 * `onRestored` doit fermer l'éditeur et recharger la liste : ce qu'il affichait n'est plus le contenu enregistré.
 */
export default function VersionHistoryButton({ kind, id, onRestored, className }: { kind: VersionKind; id: string | number; onRestored: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <GlassButton size="sm" variant="ghost" className={className} onClick={() => setOpen(true)}>
        <History size={16} />
        Historique
      </GlassButton>
      {open && (
        <GlassDialog
          wide
          title="Historique des versions"
          onClose={() => setOpen(false)}
          footer={
            <GlassButton size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Fermer
            </GlassButton>
          }
        >
          <VersionList
            kind={kind}
            id={id}
            onRestored={() => {
              setOpen(false);
              onRestored();
            }}
          />
        </GlassDialog>
      )}
    </>
  );
}

function VersionList({ kind, id, onRestored }: { kind: VersionKind; id: string | number; onRestored: () => void }) {
  const confirm = useConfirm();
  const [versions, setVersions] = useState<ContentVersion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/versions?kind=${kind}&id=${encodeURIComponent(String(id))}`);
      const body = (await res.json().catch(() => ({}))) as { versions?: ContentVersion[]; error?: string };
      if (!res.ok) throw new Error(body.error || "Impossible de charger l'historique");
      setVersions(body.versions ?? []);
    } catch (e: unknown) {
      setError(errMessage(e, "Impossible de charger l'historique"));
      setVersions([]);
    }
  }, [kind, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const restore = async (version: ContentVersion) => {
    const ok = await confirm(
      `Le contenu enregistré de ${KIND_LABELS[kind]} sera remplacé par la version du ${formatDateTimeFr(version.saved_at)}. ` +
        "Le contenu d'aujourd'hui reste dans l'historique : tu pourras y revenir. L'éditeur se ferme, ce qui n'est pas enregistré est perdu.",
      { title: "Remettre cette version ?", confirmLabel: "Remettre cette version" },
    );
    if (!ok) return;
    setBusy(version.id);
    setError(null);
    try {
      const res = await fetch("/api/admin/versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: version.id }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || "Restauration impossible");
      onRestored();
    } catch (e: unknown) {
      setError(errMessage(e, "Restauration impossible"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <p className="text-sm text-gray-500 mb-4">
        {`À chaque modification, l'ancienne version est gardée ${VERSION_RETENTION_DAYS} jours (${VERSION_MAX_PER_ITEM} au plus). Si un enregistrement ou un import a écrasé ce contenu, remets ici la version d'avant.`}
      </p>

      {error && (
        <div role="status" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {versions === null ? (
        <p className="py-10 text-center text-sm text-gray-500">Chargement…</p>
      ) : versions.length === 0 && !error ? (
        <div className="py-10 flex flex-col items-center text-center">
          <Emblem3D kind="inbox" size={88} />
          <h3 className="mt-3 text-lg font-bold text-[var(--greek-blue)]">Aucune ancienne version</h3>
          <p className="text-sm text-gray-500">Elles apparaissent dès la prochaine modification.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {versions.map((version) => {
            const days = trashDaysLeft(version.purge_at);
            return (
              <li key={version.id} className="bg-white rounded-xl border border-[rgba(197,161,72,0.25)] p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[var(--greek-blue)] truncate" title={version.title ?? ""}>
                    {version.title || "Sans titre"}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span>{formatDateTimeFr(version.saved_at)}</span>
                    <span className="rounded-full px-2 py-0.5 font-bold bg-blue-100 text-blue-700">{versionSizeLabel(kind, version.item_count)}</span>
                    <span className={days <= 3 ? "font-bold text-red-600" : ""}>
                      {days === 0 ? "disparaît aujourd'hui" : `il reste ${days} jour${days > 1 ? "s" : ""}`}
                    </span>
                  </p>
                  {version.excerpt && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{version.excerpt}</p>}
                </div>
                <div className="shrink-0">
                  <GlassButton size="sm" variant="navy" disabled={busy !== null} onClick={() => void restore(version)}>
                    <RotateCcw size={16} />
                    Remettre
                  </GlassButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
