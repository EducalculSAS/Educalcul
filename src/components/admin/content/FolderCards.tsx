import FolderCard from "@/components/admin/content/FolderCard";
import DeletionDialog from "@/components/admin/content/DeletionDialog";
import type { ContentKind } from "@/components/admin/content/contentKinds";
import type { ContentFoldersState } from "@/components/admin/content/useContentFolders";
import type { useContentFolderActions } from "@/components/admin/content/useContentFolderActions";
import type { ContentFolder } from "@/lib/contentFoldersClient";

/** Les dossiers affichés en tête d'une grille de contenus. `visible` : dossiers restants après la recherche et les filtres. */
export default function FolderCards({
  kind,
  state,
  list,
  actions,
  visible,
  canReorder,
  onOpened,
}: {
  kind: ContentKind;
  state: ContentFoldersState;
  list: { prefetchFolder: (folderId: number) => void };
  actions: ReturnType<typeof useContentFolderActions>;
  visible: ContentFolder[];
  canReorder: boolean;
  /** Après l'ouverture d'un dossier (ex. vider la recherche). */
  onOpened: () => void;
}) {
  const { folders, currentFolderId, subfolderCounts } = state;
  const { deletion } = actions;
  const cards = visible.map((folder) => (
    <FolderCard
      key={`folder-${folder.id}`}
      folder={folder}
      noun={kind.noun}
      subfolderCount={currentFolderId === null ? 0 : (subfolderCounts.get(folder.id) ?? 0)}
      isDropTarget={actions.dragOverFolderId === folder.id}
      onDragStart={(e) => actions.handleFolderDragStart(e, folder.id)}
      onDragOver={(e) => actions.handleDragOver(e, folder.id)}
      onDragLeave={actions.handleDragLeave}
      onDrop={(e) => void actions.handleDrop(e, folder.id)}
      onPointerEnter={() => list.prefetchFolder(folder.id)}
      onOpen={() => { state.setCurrentFolderId(folder.id); onOpened(); }}
      onEdit={() => state.openEditFolderModal(folder)}
      onDelete={() => void actions.handleDeleteFolder(folder)}
      onMove={canReorder && folders.length > 1 ? (direction) => void actions.moveFolder(folder.id, direction) : undefined}
      canMoveBack={folders[0]?.id !== folder.id}
      canMoveForward={folders[folders.length - 1]?.id !== folder.id}
    />
  ));
  return (
    <>
      {cards}
      {deletion && (
        <DeletionDialog
          title={`Supprimer « ${deletion.folder.name} » ?`}
          noun={kind.noun}
          intro="Ce dossier contient"
          summary={deletion.summary}
          confirmLabel="Supprimer le dossier et son contenu"
          onConfirm={deletion.confirm}
          onCancel={deletion.cancel}
        />
      )}
    </>
  );
}
