import { useState, useMemo } from "react";
import { useSessionFolderId } from "@/lib/useSessionFolderId";
import { buildBreadcrumbs, type ContentFolder } from "@/lib/contentFoldersClient";
import { compareFolderOrder } from "@/lib/contentOrder";
import { getEffectiveFolderLevel } from "@/lib/constants";
import type { ContentKind } from "@/components/admin/content/contentKinds";

export interface FolderFormData {
  name: string;
  status: "published" | "draft" | "archived";
  color: string;
  grade_level: string;
  icon: string;
}

/** État des dossiers d'une page admin : dossier courant (retenu dans un cookie
 * de session), liste plate, et tout ce qui en est DÉRIVÉ en mémoire (dossiers
 * affichés, fil d'Ariane, compteurs de sous-dossiers, niveau imposé) : ils
 * s'affichent au clic, sans attendre le réseau. Porte aussi l'état de la
 * fenêtre de création / modification de dossier.
 * `folderStatusFilter` : filtre de statut appliqué aussi aux dossiers
 * (omis pour les exercices, dont les dossiers ne sont pas filtrés). */
export function useContentFolders(
  kind: ContentKind,
  opts: {
    initialFolderId: number | null;
    initialAllFolders: ContentFolder[];
    folderStatusFilter?: string;
  },
) {
  const { folderStatusFilter } = opts;
  const [currentFolderId, setCurrentFolderId] = useSessionFolderId(kind.sessionKey, opts.initialFolderId);
  const [allFolders, setAllFolders] = useState<ContentFolder[]>(opts.initialAllFolders);

  const folders = useMemo(
    () =>
      allFolders.filter(
        (f) =>
          (currentFolderId === null ? f.parent_id === null : f.parent_id === currentFolderId) &&
          (folderStatusFilter === undefined || folderStatusFilter === "all" || f.status === folderStatusFilter),
      ).sort(compareFolderOrder),
    [allFolders, currentFolderId, folderStatusFilter],
  );
  const breadcrumbs = useMemo(
    () => (currentFolderId === null ? [] : buildBreadcrumbs(allFolders, currentFolderId)),
    [allFolders, currentFolderId],
  );
  const subfolderCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const f of allFolders) {
      if (f.parent_id !== null) counts.set(f.parent_id, (counts.get(f.parent_id) ?? 0) + 1);
    }
    return counts;
  }, [allFolders]);
  // Niveau imposé par l'espace de publication courant (dossier de niveau parent)
  const currentFolderLevel = getEffectiveFolderLevel(breadcrumbs);

  // Fenêtre de création / modification d'un dossier
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<ContentFolder | null>(null);
  const [folderFormData, setFolderFormData] = useState<FolderFormData>({
    name: "",
    status: "draft",
    color: kind.folderColors[0],
    grade_level: "6eme",
    icon: "",
  });

  /** Bouton « Nouveau dossier » : formulaire vierge, couleur du dossier racine courant. */
  const openNewFolderModal = () => {
    setEditingFolder(null);
    setFolderFormData({
      name: "",
      status: "draft",
      color: breadcrumbs[0]?.color || kind.folderColors[0],
      grade_level: currentFolderLevel || "6eme",
      icon: "",
    });
    setIsFolderModalOpen(true);
  };

  const openEditFolderModal = (folder: ContentFolder) => {
    setEditingFolder(folder);
    setFolderFormData({
      name: folder.name,
      status: folder.status,
      color: folder.color || kind.folderColors[0],
      grade_level: folder.grade_level || "6eme",
      icon: folder.icon || "",
    });
    setIsFolderModalOpen(true);
  };

  return {
    currentFolderId, setCurrentFolderId,
    allFolders, setAllFolders,
    folders, breadcrumbs, subfolderCounts, currentFolderLevel,
    isFolderModalOpen, setIsFolderModalOpen,
    editingFolder, setEditingFolder,
    folderFormData, setFolderFormData,
    openNewFolderModal, openEditFolderModal,
  };
}

export type ContentFoldersState = ReturnType<typeof useContentFolders>;
