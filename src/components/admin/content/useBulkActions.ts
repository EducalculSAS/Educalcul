import { useConfirm } from "@/components/ConfirmDialog";
import type { ContentKind } from "@/components/admin/content/contentKinds";
import { BULK_MAX } from "@/lib/contentSummary";
import { plural } from "@/lib/plural";

export interface BulkList<T> {
  change: (next: (all: T[]) => T[]) => () => void;
  reload: () => void;
}

/** Actions sur les fiches cochées : l'écran change tout de suite, et revient en arrière si le serveur refuse. */
export function useBulkActions<T extends { id: string; status: string }>(
  kind: ContentKind,
  currentFolderId: number | null,
  list: BulkList<T>,
  selection: { selected: T[]; clear: () => void; set: (ids: string[]) => void },
) {
  const confirm = useConfirm();

  const run = async (body: { action: string; folderId?: number | null }, next: (all: T[], picked: Set<string>) => T[]) => {
    const ids = selection.selected.map((x) => String(x.id));
    if (ids.length > BULK_MAX) return alert(`Au plus ${BULK_MAX} éléments à la fois.`);
    const picked = new Set(ids);
    const undo = list.change((all) => next(all, picked));
    selection.clear();
    const response = await fetch("/api/admin/content-bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: kind.folderType, ids, ...body }),
    }).catch(() => null);
    if (!response?.ok) {
      undo();
      selection.set(ids);
      const result = await response?.json().catch(() => null);
      alert(result?.error || "L'action a échoué.");
    }
    list.reload();
  };

  const without = (all: T[], picked: Set<string>) => all.filter((x) => !picked.has(String(x.id)));

  return {
    move: (folderId: number | null) =>
      folderId === currentFolderId ? undefined : run({ action: "move", folderId }, without),
    remove: () => run({ action: "delete" }, without),
    setStatus: async (status: "draft" | "published") => {
      const count = plural(selection.selected.length, "élément");
      if (status === "published" && !(await confirm(`Publier ${count} ? Les élèves les verront.`, { title: "Publier ?", confirmLabel: "Publier", danger: false }))) return;
      await run({ action: status === "draft" ? "draft" : "publish" }, (all, picked) =>
        all.map((x) => (picked.has(String(x.id)) ? { ...x, status } : x)),
      );
    },
  };
}
