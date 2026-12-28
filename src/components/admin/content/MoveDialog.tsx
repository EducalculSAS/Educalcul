import { useMemo, useState } from "react";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassDialog from "@/components/ui/GlassDialog";
import ProgressiveList from "@/components/ui/ProgressiveList";
import { folderPaths, type ContentFolder } from "@/lib/contentFoldersClient";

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
  const all = useMemo(() => [{ id: null, path: "Racine" }, ...folderPaths(folders)], [folders]);
  const shown = all.filter((f) => f.id !== currentFolderId && f.path.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <GlassDialog title="Déplacer vers…" onClose={onClose}>
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher un dossier..."
        aria-label="Rechercher un dossier"
        className="mb-3 w-full rounded-xl px-3 py-2 text-sm"
      />
      <div className="flex flex-col gap-1.5 pb-2" data-glass-alone>
        <ProgressiveList key={search} items={shown}>{(f) => (
          <GlassChoice key={f.id ?? "root"} shape="row" lite className="px-4 py-2.5 text-sm break-words" onClick={() => onChoose(f.id)}>
            {f.path}
          </GlassChoice>
        )}</ProgressiveList>
        {shown.length === 0 && <p className="text-sm text-gray-500">Aucun dossier trouvé.</p>}
      </div>
    </GlassDialog>
  );
}
