"use client";
/* eslint-disable @next/next/no-img-element -- extrait d'un composant qui affiche des images à adresse libre */
import { plainMath } from "@/lib/plainMath";
import MathText from "@/components/MathText";
import GlassButton from "@/components/ui/GlassButton";
import DifficultyBadge from "@/components/DifficultyBadge";
import { difficultyBorderClass } from "@/lib/difficultyLevels";
import Emblem3D from "@/components/Emblem3D";
import PageLoader from "@/components/PageLoader";
import ContentCardMenu from "@/components/admin/content/ContentCardMenu";
import SelectBox from "@/components/admin/content/SelectBox";
import type { Selection } from "@/components/admin/content/useSelection";
import { formatDateFr } from "@/lib/formatDate";
import { openPreviewLoadingWindow } from "@/lib/openPreviewWindow";
import { type Course } from "@/components/admin/AdminCoursesClient";

type CourseGridProps = {
  selection: Selection;
  gridRef: React.RefObject<HTMLDivElement | null>;
  loading: boolean;
  /** Cartes des sous-dossiers (FolderCards), affichées avant les contenus. */
  folderCards: React.ReactNode;
  hasFolders: boolean;
  openNewFolderModal: () => void;
  filteredCourses: Course[];
  handleDragStart: (e: React.DragEvent, courseId: string) => void;
  setDraggedCourseId: React.Dispatch<React.SetStateAction<string | null>>;
  draggedCourseId: string | null;
  getStatusBadge: (status: string) => React.JSX.Element;
  canReorder: boolean;
  moveCourse: (courseId: string, direction: -1 | 1) => Promise<void>;
  getFullCourse: (course: Course) => Promise<Course>;
  handlePreview: (course: Course, win?: Window | null) => Promise<void>;
  handleOpenModal: (mode: 'create' | 'edit', course?: Course) => void;
  handleDelete: (course: Course) => Promise<void>;
};

export default function CourseGrid(props: CourseGridProps) {
  const { selection, gridRef, loading, folderCards, hasFolders, openNewFolderModal, filteredCourses, handleDragStart, setDraggedCourseId, draggedCourseId, getStatusBadge, canReorder, moveCourse, getFullCourse, handlePreview, handleOpenModal, handleDelete } = props;

  const preview = (course: Course) => {
    // Onglet ouvert AVANT d'attendre le contenu : voir openContentPreview.
    const win = openPreviewLoadingWindow();
    void getFullCourse(course).then((full) => handlePreview(full, win));
  };
  const edit = async (course: Course) => handleOpenModal("edit", await getFullCourse(course));
  return (
    <div
    ref={gridRef}
    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
  >
    {/* Loading State */}
    {/* Indicateur seulement si l'attente dure (appear-late : 400 ms) —
        un dossier qui s'ouvre vite ne doit rien faire clignoter. */}
    {loading && (
      <div className="col-span-full appear-late order-last">
        <PageLoader className="h-24" />
      </div>
    )}
  
    {/* Empty State */}
    {!loading &&
      !hasFolders &&
      filteredCourses.length === 0 && (
        <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-[rgba(197,161,72,0.25)] border-dashed">
          <div className="flex flex-col items-center justify-center">
            <Emblem3D kind="folder" size={72} className="mb-3" />
            <p>Ce dossier est vide</p>
            <GlassButton size="sm" variant="outline" onClick={openNewFolderModal}>Créer un dossier</GlassButton>
          </div>
        </div>
      )}
  
    {folderCards}

    {/* Courses List */}
    {!loading &&
      filteredCourses.map((course) => (
        <div
          key={`course-${course.id}`}
          draggable
          onClick={() => void edit(course)}
          onDragStart={(e) => handleDragStart(e, course.id)}
          onDragEnd={() => setDraggedCourseId(null)}
          className={`bg-white rounded-xl shadow-sm border-2 relative transition-shadow has-[[role=menu]]:z-30 flex flex-col h-full cursor-pointer ${
            draggedCourseId === course.id
              ? "border-[var(--greek-blue)] opacity-50 border-dashed"
              : `${difficultyBorderClass(course.difficulty_level)} hover:shadow-md`
          }`}
        >
          <SelectBox title={course.title} checked={selection.has(course.id)} onToggle={() => selection.toggle(course.id)} />
          <div className="relative h-40 bg-gray-100 card-cover flex-shrink-0">
            {course.thumbnail_url ? (
              <img
                src={course.thumbnail_url}
                alt={plainMath(course.title)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[var(--greek-blue)]/5">
                <img
                  src="/logo.png"
                  alt="Educalcul"
                  className="w-12 h-12 object-contain opacity-20"
                />
              </div>
            )}
            <div className="absolute top-2 right-2">
              {getStatusBadge(course.status)}
            </div>
          </div>
  
          <div className="p-4 flex-1 flex flex-col">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--greek-gold)]">
                {course.subject || "Algèbre"}
              </span>
              <DifficultyBadge level={course.difficulty_level} />
            </div>
            <h3
              className="font-bold text-lg text-[var(--greek-blue)] mb-2 line-clamp-1"
              title={plainMath(course.title)}
            >
              <MathText text={course.title} />
            </h3>
            <p className="text-gray-500 text-sm line-clamp-2 mb-4 flex-1">
              <MathText text={course.description || "Aucune description"} />
            </p>
  
            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[rgba(197,161,72,0.25)] mt-auto">
              <span className="text-xs text-gray-400">
                {formatDateFr(course.created_at)}
              </span>
              <ContentCardMenu
                title={course.title}
                onPreview={() => preview(course)}
                onEdit={() => void edit(course)}
                onDelete={() => void handleDelete(course)}
                order={canReorder && filteredCourses.length > 1 ? {
                  isFirst: filteredCourses[0]?.id === course.id,
                  isLast: filteredCourses[filteredCourses.length - 1]?.id === course.id,
                  move: (direction) => void moveCourse(course.id, direction),
                } : undefined}
              />
            </div>
          </div>
        </div>
      ))}
  </div>
  );
}
