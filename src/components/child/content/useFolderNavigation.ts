"use client";

import { useState, useEffect } from "react";
import { useSessionFolderId } from "@/lib/useSessionFolderId";
import { isFolderInLevelScope } from "@/lib/childCatalog";

export interface CatalogFolder {
  id: number; parent_id: number | null; name: string; color?: string; icon?: string; grade_level?: string; display_order?: number | null;
}

/** Navigation par dossiers commune aux catalogues (cours, exercices, quiz) :
 * dossier courant mémorisé dans un cookie de session, fil d'Ariane, choix du
 * niveau quand plusieurs niveaux sont visibles, et liste des sous-dossiers à
 * afficher. `storageKey` distingue le cookie de chaque catalogue. */
export function useFolderNavigation({
  allFolders, levelFolderId, rootFolderIds, storageKey, initialFolderId,
}: {
  allFolders: CatalogFolder[];
  levelFolderId: number | null;
  /** Plusieurs niveaux visibles : un dossier racine par niveau (voir resolveLevelScope). */
  rootFolderIds?: number[] | null;
  storageKey: string;
  /** Le même cookie, lu par le serveur : sinon son rendu part de la racine et ne correspond pas à celui du navigateur. */
  initialFolderId: number | null;
}) {
  const [currentFolderId, setCurrentFolderId] = useSessionFolderId(storageKey, initialFolderId);
  const [breadcrumbs, setBreadcrumbs] = useState<{ id: number; name: string }[]>([]);
  const [selectedRootId, setSelectedRootId] = useState<number | null>(rootFolderIds?.[0] ?? null);
  const activeRootId = rootFolderIds?.includes(selectedRootId ?? -1) ? selectedRootId : rootFolderIds?.[0] ?? null;
  const rootFolderScopeKey = rootFolderIds?.join(",") ?? "";
  const hasMultipleRoots = (rootFolderIds?.length ?? 0) > 1;

  useEffect(() => {
    if (hasMultipleRoots) {
      setCurrentFolderId(null);
      setBreadcrumbs([]);
    }
  }, [rootFolderScopeKey, hasMultipleRoots, setCurrentFolderId]);

  const navigateToFolder = (folderId: number, folderName: string) => {
    setBreadcrumbs([...breadcrumbs, { id: folderId, name: folderName }]);
    setCurrentFolderId(folderId);
  };

  const navigateToBreadcrumb = (index: number) => {
    if (index === -1) {
      setBreadcrumbs([]);
      setCurrentFolderId(null);
    } else {
      setBreadcrumbs(breadcrumbs.slice(0, index + 1));
      setCurrentFolderId(breadcrumbs[index].id);
    }
  };

  /** Changement de niveau : on repart de la racine du niveau choisi. */
  const selectRoot = (rootId: number) => {
    setSelectedRootId(rootId);
    setCurrentFolderId(null);
    setBreadcrumbs([]);
  };

  useEffect(() => {
    if (currentFolderId !== null && !isFolderInLevelScope(allFolders, currentFolderId, { levelFolderId, rootFolderIds: rootFolderIds ?? null })) {
      setCurrentFolderId(null);
      return;
    }
    if (allFolders.length === 0 || currentFolderId === null) {
      setBreadcrumbs([]);
      return;
    }
    const path: { id: number; name: string }[] = [];
    let f = allFolders.find((x) => x.id === currentFolderId);
    while (f && f.id !== levelFolderId) {
      path.unshift({ id: f.id, name: f.name });
      const parentId = f.parent_id;
      f = parentId ? allFolders.find((x) => x.id === parentId) : undefined;
    }
    setBreadcrumbs(path);
  }, [allFolders, currentFolderId, levelFolderId, rootFolderIds, setCurrentFolderId]);

  const displayParentId = currentFolderId === null ? (rootFolderIds ? activeRootId : levelFolderId) : currentFolderId;
  const currentFolders = allFolders
    .filter((f) => (displayParentId === null && rootFolderIds ? rootFolderIds.includes(f.id) : f.parent_id === displayParentId))
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

  return {
    currentFolderId, activeRootId, breadcrumbs, displayParentId, currentFolders,
    navigateToFolder, navigateToBreadcrumb, selectRoot,
  };
}

export type FolderNavigation = ReturnType<typeof useFolderNavigation>;
