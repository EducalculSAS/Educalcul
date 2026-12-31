"use client";

import type { ReactNode, Ref } from "react";
import { ArrowLeft } from "lucide-react";
import FolderEmblem from "@/components/child/FolderEmblem";
import LevelScopePicker from "@/components/child/LevelScopePicker";
import FolderLevelBadge from "@/components/ui/FolderLevelBadge";
import GlassIconButton from "@/components/ui/GlassIconButton";
import CatalogEmptyState from "@/components/child/content/CatalogEmptyState";
import type { CatalogFolder, FolderNavigation } from "@/components/child/content/useFolderNavigation";
import type { ComponentProps } from "react";
import type Emblem3D from "@/components/Emblem3D";

/** Corps des catalogues par dossiers : choix du niveau, bouton « Retour »,
 * grille de dossiers puis les cartes de contenu (`children`), ou l'encart
 * « Dossier vide » quand il n'y a rien. */
export default function FolderBrowser({
  nav, allFolders, rootFolderIds, hasItems, emptyEmblem, emptyText, containerRef, children,
}: {
  nav: FolderNavigation;
  allFolders: CatalogFolder[];
  rootFolderIds?: number[] | null;
  /** Y a-t-il des contenus (cours, exercices, quiz) dans le dossier affiché ? */
  hasItems: boolean;
  emptyEmblem: ComponentProps<typeof Emblem3D>["kind"];
  emptyText: ReactNode;
  containerRef?: Ref<HTMLDivElement>;
  /** Cartes de contenu, affichées après les dossiers. */
  children: ReactNode;
}) {
  const { currentFolderId, activeRootId, breadcrumbs, currentFolders, navigateToFolder, navigateToBreadcrumb, selectRoot } = nav;
  return (
    <div className="space-y-8" ref={containerRef}>
      {rootFolderIds && activeRootId !== null && (
        <LevelScopePicker
          folders={allFolders}
          rootFolderIds={rootFolderIds}
          value={activeRootId}
          onChange={selectRoot}
        />
      )}
      {currentFolderId !== null && (
        // Le nom du dossier dit où l'on est ; un second bouton « Retour » doublait celui de l'en-tête.
        <div className="flex items-center gap-3 !mb-4">
          <GlassIconButton icon={ArrowLeft} color="gray" onClick={() => navigateToBreadcrumb(breadcrumbs.length - 2)} aria-label="Dossier précédent" />
          <h2 className="min-w-0 text-xl font-bold text-[var(--greek-blue)]">{breadcrumbs.at(-1)?.name}</h2>
        </div>
      )}

      {currentFolders.length === 0 && !hasItems ? (
        <CatalogEmptyState emblem={emptyEmblem} title="Dossier vide">{emptyText}</CatalogEmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
          {currentFolders.map((folder, index) => (
            <div
              key={folder.id}
              onClick={() => navigateToFolder(folder.id, folder.name)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  navigateToFolder(folder.id, folder.name);
                }
              }}
              className="group bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)] transition-all cursor-pointer hover:shadow-xl hover:-translate-y-1 flex flex-row items-center gap-4 text-left max-md:py-4 md:flex-col md:justify-center md:gap-0 md:text-center animate-fade-bounce"
              style={{ animationDelay: `${Math.min(index, 6) * 30}ms` }}
            >
              <FolderEmblem icon={folder.icon} color={folder.color} className="md:mb-3" />
              <div className="min-w-0 flex-1 md:w-full">
                <h3 className="font-bold text-[var(--greek-blue)] text-lg md:text-xl md:px-2">{folder.name}</h3>
                <FolderLevelBadge gradeLevel={folder.grade_level} color={folder.color} />
              </div>
            </div>
          ))}
          {children}
        </div>
      )}
    </div>
  );
}
