import { useState } from "react";
import FolderTree, { type TreeItem } from "@/components/admin/content/FolderTree";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import { buildBreadcrumbs, type ContentFolder } from "@/lib/contentFoldersClient";
import { folderTreeRows } from "@/lib/folderTree";

/** Choix du dossier de destination d'une sélection. */
export default function MoveDialog({
  folders,
  currentFolderId,
  onChoose,
  onClose,
}: {
  folders: ContentFolder[];
  currentFolderId: number | null;
  onChoose: (folderId: number | null) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<number | null>();
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(
    () => new Set(currentFolderId === null ? [] : buildBreadcrumbs(folders, currentFolderId).map((f) => f.id)),
  );

  const rows = folderTreeRows(folders, expanded, search).map(({ folder, ...row }): TreeItem => (
    { ...row, id: folder.id, name: folder.name, count: folder.item_count }
  ));
  const items: TreeItem[] = "racine".includes(search.trim().toLowerCase())
    ? [{ id: null, name: "Racine", depth: 0, hasChildren: false, open: false }, ...rows]
    : rows;
  // Un dossier replié ou écarté par la recherche n'est plus un choix valable : on ne déplace que vers ce qu'on voit.
  const canMove = chosen !== undefined && items.some((i) => i.id === chosen);

  const toggle = (id: number) => {
    if (search.trim()) return;
    const next = new Set(expanded);
    if (!next.delete(id)) next.add(id);
    setExpanded(next);
  };

  return (
    <GlassDialog
      title="Déplacer vers…"
      onClose={onClose}
      footer={
        <>
          <GlassButton size="sm" variant="ghost" onClick={onClose}>Annuler</GlassButton>
          <GlassButton size="sm" variant="navy" disabled={!canMove} onClick={() => canMove && onChoose(chosen)}>Déplacer ici</GlassButton>
        </>
      }
    >
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher un dossier..."
        aria-label="Rechercher un dossier"
        className="mb-3 w-full rounded-xl px-3 py-2 text-sm"
      />
      <div className="h-[50dvh] overflow-y-auto">
        <FolderTree
          key={search}
          items={items}
          currentId={currentFolderId}
          chosenId={chosen}
          onChoose={setChosen}
          onToggle={toggle}
        />
        {items.length === 0 && <p className="text-sm text-gray-500">Aucun dossier trouvé.</p>}
      </div>
    </GlassDialog>
  );
}
