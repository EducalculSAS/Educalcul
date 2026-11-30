"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RotateCcw, Search, Trash2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import GlassIconButton from "@/components/ui/GlassIconButton";
import Emblem3D from "@/components/Emblem3D";
import { useConfirm } from "@/components/ConfirmDialog";
import { formatDateFr } from "@/lib/formatDate";
import { getLevelLabel } from "@/lib/constants";
import { errMessage } from "@/lib/safeError";
import {
  TRASH_AREA_LABELS,
  TRASH_KIND_LABELS,
  TRASH_RETENTION_DAYS,
  isTrashFolderKind,
  trashDaysLeft,
  type TrashArea,
  type TrashItem,
} from "@/lib/trash";

const PAGE = 100;

/**
 * Bouton « Corbeille » d'une rubrique admin (cours, exercices ou quiz) + sa fenêtre. Tout ce qui est supprimé reste ici
 * 30 jours : on peut le restaurer, le supprimer définitivement ou vider la corbeille. Après 30 jours, la base l'efface seule.
 */
export default function TrashButton({ area, onRestored }: { area: TrashArea; onRestored: () => void }) {
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [items, setItems] = useState<TrashItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const label = TRASH_AREA_LABELS[area];

  const loadCount = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/trash?area=${area}&count=1`);
      if (res.ok) setCount(((await res.json()) as { count: number }).count);
    } catch {
      /* le compteur est un confort : la fenêtre reste utilisable sans lui */
    }
  }, [area]);

  const loadItems = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(`/api/admin/trash?area=${area}`);
      const body = (await res.json().catch(() => ({}))) as { items?: TrashItem[]; error?: string };
      if (!res.ok) throw new Error(body.error || "Impossible de charger la corbeille");
      setItems(body.items ?? []);
      setCount(body.items?.length ?? 0);
    } catch (e: unknown) {
      setError(errMessage(e, "Impossible de charger la corbeille"));
      setItems([]);
    }
  }, [area]);

  useEffect(() => {
    void loadCount();
  }, [loadCount]);

  const openDialog = () => {
    setMessage(null);
    setQuery("");
    setShown(PAGE);
    setItems(null);
    setOpen(true);
    void loadItems();
  };

  const restore = async (item: TrashItem) => {
    setBusy(item.id);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/trash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; restored?: { links_reset?: string[] } };
      if (!res.ok) throw new Error(body.error || "Restauration impossible");
      const reset = body.restored?.links_reset ?? [];
      setMessage(
        `« ${item.title ?? "Sans titre"} » est restauré.` +
          (reset.length ? " Son dossier ou son cours n'existe plus : il est remis à la racine." : ""),
      );
      setItems((list) => (list ?? []).filter((x) => x.id !== item.id));
      setCount((c) => (c == null ? c : Math.max(0, c - 1)));
      onRestored();
    } catch (e: unknown) {
      setError(errMessage(e, "Restauration impossible"));
    } finally {
      setBusy(null);
    }
  };

  const purgeOne = async (item: TrashItem) => {
    const ok = await confirm(
      `« ${item.title ?? "Sans titre"} » sera supprimé pour toujours. Il ne sera plus possible de le récupérer.`,
      { title: "Supprimer définitivement ?", confirmLabel: "Supprimer définitivement", danger: true },
    );
    if (!ok) return;
    setBusy(item.id);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/trash?id=${item.id}`, { method: "DELETE" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || "Suppression impossible");
      setItems((list) => (list ?? []).filter((x) => x.id !== item.id));
      setCount((c) => (c == null ? c : Math.max(0, c - 1)));
    } catch (e: unknown) {
      setError(errMessage(e, "Suppression impossible"));
    } finally {
      setBusy(null);
    }
  };

  const emptyAll = async () => {
    const ok = await confirm(
      `Tout ce qui est dans la corbeille des ${label} (${items?.length ?? 0} élément${(items?.length ?? 0) > 1 ? "s" : ""}) sera supprimé pour toujours.`,
      { title: "Vider la corbeille ?", confirmLabel: "Vider la corbeille", danger: true },
    );
    if (!ok) return;
    setBusy("all");
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/trash?area=${area}&all=1`, { method: "DELETE" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || "Impossible de vider la corbeille");
      setItems([]);
      setCount(0);
      setMessage("Corbeille vidée.");
    } catch (e: unknown) {
      setError(errMessage(e, "Impossible de vider la corbeille"));
    } finally {
      setBusy(null);
    }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (items ?? []).filter((x) => !q || (x.title ?? "").toLowerCase().includes(q));
  }, [items, query]);

  return (
    <>
      <GlassButton size="sm" variant="ghost" onClick={openDialog}>
        <Trash2 size={16} />
        Corbeille{count ? ` (${count})` : ""}
      </GlassButton>

      {open && (
        <GlassDialog
          wide
          title={`Corbeille : ${label}`}
          onClose={() => setOpen(false)}
          footer={
            <>
              <GlassButton size="sm" variant="danger" disabled={!items?.length || busy !== null} onClick={() => void emptyAll()}>
                <Trash2 size={16} />
                Vider la corbeille
              </GlassButton>
              <GlassButton size="sm" variant="ghost" onClick={() => setOpen(false)}>
                Fermer
              </GlassButton>
            </>
          }
        >
          <p className="text-sm text-gray-500 mb-4">
            Ce que tu supprimes reste ici {TRASH_RETENTION_DAYS} jours, puis disparaît définitivement. Tu peux le restaurer, ou le supprimer toi-même avant.
            Un dossier restauré revient vide : son contenu avait été déplacé à la racine.
          </p>

          {(error || message) && (
            <div
              role="status"
              className={`mb-4 rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"}`}
            >
              {error || message}
            </div>
          )}

          {items === null ? (
            <p className="py-10 text-center text-sm text-gray-500">Chargement…</p>
          ) : items.length === 0 ? (
            <div className="py-10 flex flex-col items-center text-center">
              <Emblem3D kind="inbox" size={88} />
              <h3 className="mt-3 text-lg font-bold text-[var(--greek-blue)]">La corbeille est vide</h3>
              <p className="text-sm text-gray-500">Les {label} que tu supprimes apparaîtront ici.</p>
            </div>
          ) : (
            <>
              {items.length > 6 && (
                <div className="relative mb-3">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setShown(PAGE);
                    }}
                    placeholder="Rechercher dans la corbeille"
                    aria-label="Rechercher dans la corbeille"
                    className="w-full pl-9 pr-4 py-2.5 border border-[rgba(197,161,72,0.25)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--greek-blue)]/20 bg-white text-sm"
                  />
                </div>
              )}

              <ul className="space-y-2">
                {visible.slice(0, shown).map((item) => {
                  const days = trashDaysLeft(item.purge_at);
                  const folder = isTrashFolderKind(item.kind);
                  return (
                    <li
                      key={item.id}
                      className="bg-white rounded-xl border border-[rgba(197,161,72,0.25)] p-3 flex flex-col sm:flex-row sm:items-center gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[var(--greek-blue)] truncate" title={item.title ?? ""}>
                          {item.title || "Sans titre"}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={`rounded-full px-2 py-0.5 font-bold ${folder ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                            {TRASH_KIND_LABELS[item.kind] ?? item.kind}
                          </span>
                          {item.level && <span>{getLevelLabel(item.level)}</span>}
                          <span>supprimé le {formatDateFr(item.deleted_at)}</span>
                          <span className={days <= 3 ? "font-bold text-red-600" : ""}>
                            {days === 0 ? "disparaît aujourd'hui" : `il reste ${days} jour${days > 1 ? "s" : ""}`}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <GlassButton size="sm" variant="navy" disabled={busy !== null} onClick={() => void restore(item)}>
                          <RotateCcw size={16} />
                          Restaurer
                        </GlassButton>
                        <GlassIconButton
                          icon={Trash2}
                          color="red"
                          size="sm"
                          loading={busy === item.id}
                          disabled={busy !== null}
                          onClick={() => void purgeOne(item)}
                          aria-label={`Supprimer définitivement « ${item.title ?? "Sans titre"} »`}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>

              {visible.length === 0 && <p className="py-6 text-center text-sm text-gray-500">Aucun résultat.</p>}
              {visible.length > shown && (
                <div className="pt-3 flex justify-center">
                  <GlassButton size="sm" variant="outline" onClick={() => setShown((n) => n + PAGE)}>
                    Afficher plus ({visible.length - shown})
                  </GlassButton>
                </div>
              )}
            </>
          )}
        </GlassDialog>
      )}
    </>
  );
}
