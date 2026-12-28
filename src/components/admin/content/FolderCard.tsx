import { ArrowLeft, ArrowRight, Edit, Trash2 } from "lucide-react";
import FolderEmblem from "@/components/child/FolderEmblem";
import GlassMenu from "@/components/ui/GlassMenu";
import type { ContentFolder } from "@/lib/contentFoldersClient";

const STATUS_LABELS: Record<string, string> = { published: "Publié", archived: "Archivé", draft: "Brouillon" };
const plural = (n: number, word: string) => `${n} ${word}${n > 1 && !/[sz]$/.test(word) ? "s" : ""}`;

/** Carte d'un dossier dans les trois bibliothèques admin (cours, exercices, quiz) : un clic l'ouvre, « … » porte les actions. */
export default function FolderCard({
  folder,
  noun,
  subfolderCount,
  isDropTarget,
  onOpen,
  onEdit,
  onDelete,
  onMove,
  canMoveBack,
  canMoveForward,
  ...events
}: {
  folder: ContentFolder;
  /** « cours », « exercice » ou « quiz », pour le compteur. */
  noun: string;
  subfolderCount: number;
  isDropTarget: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
  /** Absent quand l'ordre ne peut pas changer (recherche ou filtre en cours). */
  onMove?: (direction: -1 | 1) => void;
  canMoveBack: boolean;
  canMoveForward: boolean;
} & Pick<React.HTMLAttributes<HTMLDivElement>, "onPointerEnter" | "onDragStart" | "onDragOver" | "onDragLeave" | "onDrop">) {
  const counts = [subfolderCount > 0 && plural(subfolderCount, "dossier"), !!folder.item_count && plural(folder.item_count, noun)].filter(Boolean);

  return (
    <div
      draggable
      {...events}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`bg-white rounded-2xl px-4 py-6 shadow-sm border transition-[box-shadow,transform] group cursor-pointer relative flex flex-col items-center justify-center text-center sm:min-h-52 has-[[role=menu]]:z-30 ${
        isDropTarget
          ? "border-[var(--greek-blue)] ring-2 ring-[var(--greek-blue)]/20 bg-blue-50"
          : "border-[rgba(197,161,72,0.25)] hover:shadow-lg hover:-translate-y-1"
      }`}
    >
      <div className="absolute top-3 right-3 z-10">
        <GlassMenu
          label={`Actions du dossier ${folder.name}`}
          items={[
            { label: "Modifier", icon: Edit, onSelect: onEdit },
            onMove && { label: "Avancer dans l'ordre", icon: ArrowLeft, onSelect: () => onMove(-1), disabled: !canMoveBack, keepOpen: true },
            onMove && { label: "Reculer dans l'ordre", icon: ArrowRight, onSelect: () => onMove(1), disabled: !canMoveForward, keepOpen: true },
            !folder.is_system && { label: "Mettre à la corbeille", icon: Trash2, onSelect: onDelete, danger: true },
          ]}
        />
      </div>

      <FolderEmblem icon={folder.icon} color={folder.color} size={56} />
      <h3 className="font-bold text-gray-800 text-lg leading-snug mb-1 w-full text-balance break-words">{folder.name}</h3>
      {!!folder.deleted_course_id && <p className="mb-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">Cours supprimé</p>}
      {!folder.is_system && <p className="text-xs text-gray-400 font-medium">{STATUS_LABELS[folder.status] ?? "Brouillon"}</p>}
      {counts.length > 0 && <p className="text-xs text-gray-400 mt-1">{counts.join(" · ")}</p>}
    </div>
  );
}
