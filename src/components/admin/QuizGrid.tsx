"use client";
/* eslint-disable @next/next/no-img-element -- extrait d'un composant qui affiche des images à adresse libre */
import { plainMath } from "@/lib/plainMath";
import MathText from "@/components/MathText";
import DifficultyBadge from "@/components/DifficultyBadge";
import { quizThumbnailSrc } from "@/lib/quizThumbnail";
import { difficultyBorderClass } from "@/lib/difficultyLevels";
import Emblem3D from "@/components/Emblem3D";
import PageLoader from "@/components/PageLoader";
import ProgressiveList from "@/components/ui/ProgressiveList";
import { BookOpen, Clock } from "lucide-react";
import ContentCardMenu from "@/components/admin/content/ContentCardMenu";
import SelectBox from "@/components/admin/content/SelectBox";
import type { Selection } from "@/components/admin/content/useSelection";
import { formatDateFr } from "@/lib/formatDate";
import { openPreviewLoadingWindow } from "@/lib/openPreviewWindow";
import { type Quiz } from "@/components/admin/AdminQuizzesClient";

type QuizGridProps = {
  selection: Selection;
  loading: boolean;
  /** Cartes des sous-dossiers (FolderCards), affichées avant les contenus. */
  folderCards: React.ReactNode;
  hasFolders: boolean;
  filteredQuizzes: Quiz[];
  handleDragStart: (e: React.DragEvent, quizId: string) => void;
  setDraggedQuizId: React.Dispatch<React.SetStateAction<string | null>>;
  draggedQuizId: string | null;
  getStatusBadge: (status: string) => React.JSX.Element;
  canReorder: boolean;
  moveItem: (itemId: string, direction: -1 | 1) => Promise<void>;
  getFullQuiz: (quiz: Quiz) => Promise<Quiz>;
  handlePreview: (quiz: Quiz, win?: Window | null) => Promise<void>;
  handleOpenModal: (quiz?: Quiz | null) => void;
  handleDelete: (id: string) => Promise<void>;
};

export default function QuizGrid(props: QuizGridProps) {
  const { selection, loading, folderCards, hasFolders, filteredQuizzes, handleDragStart, setDraggedQuizId, draggedQuizId, getStatusBadge, canReorder, moveItem, getFullQuiz, handlePreview, handleOpenModal, handleDelete } = props;

  const preview = (quiz: Quiz) => {
    // Onglet ouvert AVANT d'attendre le contenu : voir openContentPreview.
    const win = openPreviewLoadingWindow();
    void getFullQuiz(quiz).then((full) => handlePreview(full, win));
  };
  const edit = async (quiz: Quiz) => handleOpenModal(await getFullQuiz(quiz));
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

        <ProgressiveList key={filteredQuizzes[0]?.folder_id ?? "root"} items={filteredQuizzes}>{(quiz) => (
          <div
            key={quiz.id}
            draggable
            onClick={() => void edit(quiz)}
            onDragStart={(e) => handleDragStart(e, quiz.id)}
            onDragEnd={() => setDraggedQuizId(null)}
            className={`bg-white rounded-xl shadow-sm border-2 relative transition-shadow has-[[role=menu]]:z-30 cursor-pointer ${
              draggedQuizId === quiz.id
                ? "border-[var(--greek-blue)] opacity-50 border-dashed"
                : `${difficultyBorderClass(quiz.difficulty_level)} hover:shadow-md`
            }`}
          >
            <SelectBox title={quiz.title} checked={selection.has(quiz.id)} onToggle={() => selection.toggle(quiz.id)} />
            <div className="relative h-40 bg-gray-100 card-cover">
              {quiz.thumbnail_filename ? (
                <img
                  src={quizThumbnailSrc(quiz.thumbnail_filename)}
                  alt={plainMath(quiz.title)}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (!target.src.includes("http")) {
                      // prevent infinite loop
                    }
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <Emblem3D kind="quiz" size={64} float={false} />
                </div>
              )}
              <div className="absolute top-2 right-2">
                {getStatusBadge(quiz.status)}
              </div>
            </div>
  
            <div className="p-4">
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                <span className="flex items-center gap-1">
                  <BookOpen size={12} />
                  <MathText text={quiz.courses?.title || "Sans cours"} />
                </span>
                <DifficultyBadge level={quiz.difficulty_level} />
                {quiz.time_limit_minutes && (
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {quiz.time_limit_minutes} min
                  </span>
                )}
              </div>
  
              <h3
                className="font-semibold text-gray-900 mb-1 line-clamp-1"
                title={plainMath(quiz.title)}
              >
                <MathText text={quiz.title} />
              </h3>
              <p className="text-sm text-gray-500 line-clamp-2 mb-4 h-10">
                <MathText text={quiz.description || "Aucune description"} />
              </p>
  
              <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-[rgba(197,161,72,0.25)]">
                <span className="text-xs text-gray-400">
                  {formatDateFr(quiz.created_at)}
                </span>
                <ContentCardMenu
                  title={quiz.title}
                  onPreview={() => preview(quiz)}
                  onEdit={() => void edit(quiz)}
                  onDelete={() => void handleDelete(quiz.id)}
                  order={canReorder && filteredQuizzes.length > 1 ? {
                    isFirst: filteredQuizzes[0]?.id === quiz.id,
                    isLast: filteredQuizzes[filteredQuizzes.length - 1]?.id === quiz.id,
                    move: (direction) => void moveItem(quiz.id, direction),
                  } : undefined}
                />
              </div>
            </div>
          </div>
        )}</ProgressiveList>
  
        {!loading && filteredQuizzes.length === 0 && !hasFolders && (
          <div className="col-span-full text-center py-12 text-gray-500">
            Aucun contenu dans ce dossier
          </div>
        )}
      </>
    )}
  </div>
  );
}
