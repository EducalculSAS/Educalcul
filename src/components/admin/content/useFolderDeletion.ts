import { useState } from "react";
import { deleteFolder, folderSummary, type ContentFolder } from "@/lib/contentFoldersClient";
import { subtreeIds, type DeletionSummary } from "@/lib/contentSummary";
import { useConfirm } from "@/components/ConfirmDialog";
import type { ContentKind } from "@/components/admin/content/contentKinds";
import type { ContentFoldersState } from "@/components/admin/content/useContentFolders";

/** Suppression d'un dossier : simple confirmation s'il est vide, sinon la liste de ce qui partira avec lui. */
export function useFolderDeletion(kind: ContentKind, state: ContentFoldersState, reload: () => void) {
  const confirm = useConfirm();
  const { allFolders, setAllFolders } = state;
  const [pending, setPending] = useState<{ folder: ContentFolder; summary: DeletionSummary } | null>(null);

  const remove = async (folder: ContentFolder, withContent: boolean) => {
    const gone = new Set(subtreeIds(allFolders, folder.id));
    const before = allFolders;
    setAllFolders((all) => all.filter((f) => !gone.has(f.id)));
    const { ok, error } = await deleteFolder(kind.folderType, folder.id, withContent);
    if (!ok) {
      setAllFolders(before);
      alert(error || "Erreur lors de la suppression du dossier");
    }
    reload();
  };

  // `allFolders` est la liste complète : un filtre à l'écran ne fait jamais passer un dossier pour vide.
  const handleDeleteFolder = async (folder: ContentFolder) => {
    if (!folder.item_count && !allFolders.some((f) => f.parent_id === folder.id)) {
      if (await confirm(kind.deleteFolderPrompt(folder.name))) await remove(folder, false);
      return;
    }
    const summary = await folderSummary(kind.folderType, folder.id);
    if (summary) setPending({ folder, summary });
    else alert("Impossible de lire le contenu du dossier. Réessayez.");
  };

  const deletion = pending && {
    ...pending,
    cancel: () => setPending(null),
    confirm: () => {
      setPending(null);
      void remove(pending.folder, true);
    },
  };

  return { handleDeleteFolder, deletion };
}
