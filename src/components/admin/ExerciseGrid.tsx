"use client";
/* eslint-disable @next/next/no-img-element -- extrait d'un composant qui affiche des images à adresse libre */
import { plainMath } from "@/lib/plainMath";
import MathText from "@/components/MathText";
import { difficultyBorderClass } from "@/lib/difficultyLevels";
import Emblem3D from "@/components/Emblem3D";
import PageLoader from "@/components/PageLoader";
import ProgressiveList from "@/components/ui/ProgressiveList";
import { BookOpen } from "lucide-react";
import ContentCardMenu from "@/components/admin/content/ContentCardMenu";
import SelectBox from "@/components/admin/content/SelectBox";
import type { Selection } from "@/components/admin/content/useSelection";
import { formatDateFr } from "@/lib/formatDate";
import { openPreviewLoadingWindow } from "@/lib/openPreviewWindow";
import { type Exercise } from "@/components/admin/AdminExercisesClient";

type ExerciseGridProps = {
  selection: Selection;
  loading: boolean;
  /** Cartes des sous-dossiers (FolderCards), affichées avant les contenus. */
  folderCards: React.ReactNode;
  hasFolders: boolean;
  filteredExercises: Exercise[];
  handleDragStart: (e: React.DragEvent, exerciseId: string) => void;
  setDraggedExerciseId: React.Dispatch<React.SetStateAction<string | null>>;
  getStatusBadge: (status: string) => React.JSX.Element;
  canReorder: boolean;
  moveItem: (itemId: string, direction: -1 | 1) => Promise<void>;
  getDifficultyBadge: (level: string | null) => React.JSX.Element | null;
  getFullExercise: (exercise: Exercise) => Promise<Exercise>;
  handlePreview: (exercise: Exercise, win?: Window | null) => Promise<void>;
  openEditModal: (exercise: Exercise) => void;
  duplicateExercise: (exercise: Exercise) => Promise<void>;
  handleDelete: (id: string) => Promise<void>;
};

export default function ExerciseGrid(props: ExerciseGridProps) {
  const { selection, loading, folderCards, hasFolders, filteredExercises, handleDragStart, setDraggedExerciseId, getStatusBadge, canReorder, moveItem, getDifficultyBadge, getFullExercise, handlePreview, openEditModal, duplicateExercise, handleDelete } = props;

  const preview = (exercise: Exercise) => {
    // Onglet ouvert AVANT d'attendre le contenu : voir openContentPreview.
    const win = openPreviewLoadingWindow();
    void getFullExercise(exercise).then((full) => handlePreview(full, win));
  };
  const edit = async (exercise: Exercise) => openEditModal(await getFullExercise(exercise));
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
    {/* Indicateur seulement si l'attente dure (appear-late : 400 ms) ; les
        sous-dossiers, déjà connus, restent affichés pendant ce temps. */}
    {loading && (
      <div className="col-span-full appear-late order-last">
        <PageLoader className="h-24" />
      </div>
    )}
    {(
      <>
        {folderCards}

        <ProgressiveList key={filteredExercises[0]?.folder_id ?? "root"} items={filteredExercises}>{(exercise) => (
          <div
            key={exercise.id}
            draggable
            onClick={() => void edit(exercise)}
            onDragStart={(e) => handleDragStart(e, exercise.id)}
            onDragEnd={() => setDraggedExerciseId(null)}
            className={`bg-white rounded-xl shadow-sm border-2 ${difficultyBorderClass(exercise.difficulty_level)} relative hover:shadow-md transition-shadow has-[[role=menu]]:z-30 cursor-pointer`}
          >
            <SelectBox title={exercise.title} checked={selection.has(exercise.id)} onToggle={() => selection.toggle(exercise.id)} />
            <div className="relative h-40 bg-gray-100 card-cover">
              {exercise.thumbnail_url ? (
                <img
                  src={exercise.thumbnail_url}
                  alt={plainMath(exercise.title)}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "/placeholder-exercise.png"; // Fallback
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <Emblem3D kind="pencil" size={64} float={false} />
                </div>
              )}
              <div className="absolute top-2 right-2">
                {getStatusBadge(exercise.status)}
              </div>
            </div>
  
            <div className="p-4">
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                <span className="flex items-center gap-1">
                  <BookOpen size={12} />
                  <MathText text={exercise.courses?.title || "Sans cours"} />
                </span>
                {getDifficultyBadge(exercise.difficulty_level)}
                {exercise.category === "examen" && (
                  <span className="rounded-full bg-[var(--greek-gold)]/15 px-2 py-0.5 font-semibold text-[var(--greek-blue)]">Examen</span>
                )}
              </div>
  
              <h3
                className="font-semibold text-gray-900 mb-1 line-clamp-1"
                title={plainMath(exercise.title)}
              >
                <MathText text={exercise.title} />
              </h3>
              <p className="text-sm text-gray-500 line-clamp-2 mb-4 h-10">
                {exercise.question || "Aucune description"}
              </p>
  
              <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1 pt-2 border-t border-[rgba(197,161,72,0.25)]">
                <span className="text-xs text-gray-400">
                  {formatDateFr(exercise.created_at)}
                </span>
                <ContentCardMenu
                  title={exercise.title}
                  onPreview={() => preview(exercise)}
                  onEdit={() => void edit(exercise)}
                  onDuplicate={() => void duplicateExercise(exercise)}
                  onDelete={() => void handleDelete(exercise.id)}
                  order={canReorder && filteredExercises.length > 1 ? {
                    isFirst: filteredExercises[0]?.id === exercise.id,
                    isLast: filteredExercises[filteredExercises.length - 1]?.id === exercise.id,
                    move: (direction) => void moveItem(exercise.id, direction),
                  } : undefined}
                />
              </div>
            </div>
          </div>
        )}</ProgressiveList>
  
        {!loading && filteredExercises.length === 0 && !hasFolders && (
          <div className="col-span-full text-center py-12 text-gray-500">
            Aucun contenu dans ce dossier
          </div>
        )}
      </>
    )}
  </div>
  );
}
