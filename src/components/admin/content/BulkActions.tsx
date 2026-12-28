import { useState } from "react";
import { EyeOff, FolderInput, Send, Trash2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import GlassMenu from "@/components/ui/GlassMenu";
import DeletionDialog from "@/components/admin/content/DeletionDialog";
import MoveDialog from "@/components/admin/content/MoveDialog";
import { useBulkActions, type BulkList } from "@/components/admin/content/useBulkActions";
import type { ContentKind } from "@/components/admin/content/contentKinds";
import type { useSelection } from "@/components/admin/content/useSelection";
import type { ContentFoldersState } from "@/components/admin/content/useContentFolders";
import { summarizeItems } from "@/lib/contentSummary";
import { plural } from "@/lib/plural";

type Item = { id: string; title: string; status: string };

/** Barre fixe en bas de l'écran dès qu'une fiche est cochée, avec ses fenêtres. */
export default function BulkActions<T extends Item>({
  kind,
  state,
  list,
  selection,
}: {
  kind: ContentKind;
  state: ContentFoldersState;
  list: BulkList<T>;
  selection: ReturnType<typeof useSelection<T>>;
}) {
  const [dialog, setDialog] = useState<"move" | "delete" | null>(null);
  const { move, setStatus, remove } = useBulkActions(kind, state.currentFolderId, list, selection);
  const count = selection.selected.length;
  if (count === 0) return null;
  const close = () => setDialog(null);

  return (
    <>
      {/* Réserve de la place : la barre ne doit pas cacher la fin de la liste. */}
      <div className="h-28" aria-hidden="true" />
      <div className="pointer-events-none fixed inset-x-2 bottom-3 z-[100] flex justify-center">
        <div
          role="toolbar"
          aria-label="Actions sur la sélection"
          className="glass-panel pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-3xl px-3 py-2 backdrop-blur-xl"
        >
          <GlassCloseButton size="sm" onClick={selection.clear} aria-label="Annuler la sélection" />
          <span className="text-sm font-bold text-[var(--greek-blue)]" aria-live="polite">{plural(count, "sélectionné")}</span>
          <GlassButton size="sm" variant="outline" onClick={selection.allSelected ? selection.clear : selection.selectAll}>
            {selection.allSelected ? "Tout désélectionner" : "Tout sélectionner"}
          </GlassButton>
          <GlassButton size="sm" variant="navy" onClick={() => setDialog("move")}>
            <FolderInput size={16} aria-hidden="true" />
            <span>Déplacer</span>
          </GlassButton>
          <GlassMenu
            label="Autres actions sur la sélection"
            side="top"
            size="md"
            items={[
              { label: "Passer en brouillon", icon: EyeOff, onSelect: () => void setStatus("draft") },
              { label: "Publier", icon: Send, onSelect: () => void setStatus("published") },
              { label: "Mettre à la corbeille", icon: Trash2, onSelect: () => setDialog("delete"), danger: true },
            ]}
          />
        </div>
      </div>

      {dialog === "move" && (
        <MoveDialog
          folders={state.allFolders}
          currentFolderId={state.currentFolderId}
          onClose={close}
          onChoose={(folderId) => { close(); void move(folderId); }}
        />
      )}
      {dialog === "delete" && (
        <DeletionDialog
          title="Mettre à la corbeille ?"
          intro="La sélection contient"
          noun={kind.noun}
          summary={summarizeItems(selection.selected)}
          confirmLabel="Mettre à la corbeille"
          onCancel={close}
          onConfirm={() => { close(); void remove(); }}
        />
      )}
    </>
  );
}
