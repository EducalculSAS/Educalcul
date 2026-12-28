import { FilePlus, FolderPlus, Plus, Upload } from "lucide-react";
import TrashButton from "@/components/admin/TrashButton";
import GlassMenu from "@/components/ui/GlassMenu";
import type { TrashArea } from "@/lib/trash";

/** En-tête des trois bibliothèques admin : la corbeille et un seul bouton « Nouveau », comme dans Google Drive. */
export default function ContentHeaderActions({
  area,
  itemLabel,
  onNewItem,
  onNewFolder,
  onImport,
  onRestored,
}: {
  area: TrashArea;
  /** « Cours », « Exercice » ou « Quiz ». */
  itemLabel: string;
  onNewItem: () => void;
  onNewFolder: () => void;
  onImport: () => void;
  onRestored: () => void;
}) {
  return (
    <>
      <TrashButton area={area} onRestored={onRestored} />
      <GlassMenu
        label="Nouveau"
        button={{ icon: Plus, text: "Nouveau" }}
        items={[
          { label: itemLabel, icon: FilePlus, onSelect: onNewItem },
          { label: "Dossier", icon: FolderPlus, onSelect: onNewFolder },
          { label: "Importer un fichier JSON", icon: Upload, onSelect: onImport },
        ]}
      />
    </>
  );
}
