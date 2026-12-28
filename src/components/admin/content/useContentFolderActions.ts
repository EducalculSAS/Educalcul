import { useState } from "react";
import {
  createFolder,
  updateFolder,
  deleteFolder,
  isSelfOrDescendant,
  reorderFolders,
  type ContentFolder,
} from "@/lib/contentFoldersClient";
import { invalidateAdminCache } from "@/lib/adminCache";
import { useConfirm } from "@/components/ConfirmDialog";
import { errMessage } from "@/lib/safeError";
import type { ContentKind } from "@/components/admin/content/contentKinds";
import type { ContentFoldersState } from "@/components/admin/content/useContentFolders";
import { hasNameConflict, nameConflictMessage } from "@/components/admin/content/nameConflict";

/** Actions sur les dossiers : enregistrer, supprimer, réordonner (flèches) et
 * glisser-déposer d'un élément ou d'un dossier vers un dossier / le fil d'Ariane.
 * L'écran change tout de suite ; `reload` relit ensuite la liste en silence (et remet l'état du serveur en cas d'échec). */
export function useContentFolderActions(
  kind: ContentKind,
  state: ContentFoldersState,
  list: { items: { id: string; title: string }[]; hideItem: (id: string) => void; reload: () => void },
) {
  const confirm = useConfirm();
  const { items, hideItem, reload } = list;
  const {
    currentFolderId, allFolders, setAllFolders, folders,
    editingFolder, setEditingFolder, folderFormData, setFolderFormData, setIsFolderModalOpen,
  } = state;

  // Drag and drop state
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<number | null>(null);

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = folderFormData.name.trim();
    if (!name) return;

    if (hasNameConflict(name, { folders, items, ignoreFolderId: editingFolder?.id })) {
      alert(nameConflictMessage(kind));
      return;
    }

    try {
      const payload = {
        name: folderFormData.name,
        status: folderFormData.status,
        color: folderFormData.color,
        grade_level: folderFormData.grade_level || null,
        icon: folderFormData.icon || null,
      };
      if (editingFolder) {
        const { ok, error } = await updateFolder(kind.folderType, editingFolder.id, payload);
        if (!ok) throw new Error(error || "Échec");
        setAllFolders((all) => all.map((f) => (f.id === editingFolder.id ? { ...f, ...payload } : f)));
      } else {
        const { folder, error } = await createFolder(kind.folderType, { ...payload, parent_id: currentFolderId });
        if (!folder) throw new Error(error || "Échec");
        setAllFolders((all) => [...all, folder]);
      }

      setFolderFormData({
        name: "",
        status: "draft",
        color: kind.folderColors[0],
        grade_level: "6eme",
        icon: "",
      });
      setEditingFolder(null);
      setIsFolderModalOpen(false);
      reload();
    } catch (error: unknown) {
      console.error("Error saving folder:", error);
      alert(
        "Erreur lors de l'enregistrement du dossier: " +
          (errMessage(error) || JSON.stringify(error)),
      );
    }
  };

  const handleDeleteFolder = async (folder: ContentFolder) => {
    if (!(await confirm(kind.deleteFolderPrompt(folder.name)))) return;

    setAllFolders((all) => all.filter((f) => f.id !== folder.id));
    const { ok } = await deleteFolder(kind.folderType, folder.id);
    reload();
    if (!ok) alert("Erreur lors de la suppression du dossier");
  };

  // Ordre des dossiers du niveau courant, réglé avec les flèches : c'est celui
  // que verra l'élève. Mise à jour optimiste, annulée en cas d'échec.
  const moveFolder = async (folderId: number, direction: -1 | 1) => {
    const ordered = [...folders];
    const index = ordered.findIndex((f) => f.id === folderId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    const ranks = new Map(ordered.map((f, i) => [f.id, (i + 1) * 10]));
    const previous = allFolders;
    setAllFolders((all) => all.map((f) => (ranks.has(f.id) ? { ...f, display_order: ranks.get(f.id)! } : f)));
    const ok = await reorderFolders(kind.folderType, ordered.map((f) => f.id));
    if (ok) invalidateAdminCache(kind.cachePrefix);
    else setAllFolders(previous);
  };

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, itemId: string) => {
    e.dataTransfer.setData(kind.itemDragKey, itemId);
    setDraggedItemId(itemId);
  };

  const handleFolderDragStart = (e: React.DragEvent, folderId: number) => {
    e.dataTransfer.setData("folderId", String(folderId));
  };

  const handleDragOver = (e: React.DragEvent, folderId: number) => {
    e.preventDefault(); // Necessary to allow dropping
    setDragOverFolderId(folderId);
  };

  const handleDragLeave = () => {
    setDragOverFolderId(null);
  };

  // Déplace un élément ou un dossier (selon ce que porte dataTransfer) vers le
  // dossier cible (null = racine).
  const moveDroppedItem = async (e: React.DragEvent, targetFolderId: number | null) => {
    const itemId = e.dataTransfer.getData(kind.itemDragKey);
    const folderId = e.dataTransfer.getData("folderId");

    try {
      if (itemId) {
        if (targetFolderId === currentFolderId) return;
        hideItem(itemId);
        const response = await fetch(kind.apiPath, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: itemId,
            folder_id: targetFolderId,
          }),
        });

        if (!response.ok) throw new Error(kind.moveItemError);
      } else if (folderId) {
        if (targetFolderId !== null && Number(folderId) === targetFolderId) return;
        // Prevent cycles: target must not be the folder itself or a descendant
        if (isSelfOrDescendant(allFolders, Number(folderId), targetFolderId)) {
          alert("Impossible de déplacer un dossier dans lui-même ou un de ses sous-dossiers");
          return;
        }
        setAllFolders((all) => all.map((f) => (f.id === Number(folderId) ? { ...f, parent_id: targetFolderId } : f)));
        const { ok } = await updateFolder(kind.folderType, Number(folderId), { parent_id: targetFolderId });
        if (!ok) throw new Error("Failed to move folder");
      }
    } catch (error) {
      console.error("Error moving item:", error);
      alert("Erreur lors du déplacement");
    } finally {
      setDraggedItemId(null);
      reload();
    }
  };

  const handleDrop = async (e: React.DragEvent, targetFolderId: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverFolderId(null);
    await moveDroppedItem(e, targetFolderId);
  };

  const handleBreadcrumbDrop = async (e: React.DragEvent, targetFolderId: number | null) => {
    e.preventDefault();
    e.stopPropagation();
    await moveDroppedItem(e, targetFolderId);
  };

  return {
    draggedItemId, setDraggedItemId, dragOverFolderId,
    handleSaveFolder, handleDeleteFolder, moveFolder,
    handleDragStart, handleFolderDragStart, handleDragOver, handleDragLeave,
    handleDrop, handleBreadcrumbDrop,
  };
}
