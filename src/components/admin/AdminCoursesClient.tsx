"use client";

import { plainMath } from "@/lib/plainMath";
import dynamic from "next/dynamic";
import { useKatexIn } from "@/lib/useKatexIn";
import { useState, useRef } from "react";
import { type ContentFolder } from "@/lib/contentFoldersClient";
import { BookOpen } from "lucide-react";
import { importFromJSONFile, importIdNotice, NO_CONTENT_IMPORTED } from "@/lib/jsonIO";
import { COURSE_JSON_TEMPLATE } from "@/lib/jsonTemplates";
import type { Chapter } from "@/components/admin/CourseBuilder";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import SubjectAreasEditor from "@/components/admin/SubjectAreasEditor";
import { useSubjectAreas } from "@/lib/useSubjectAreas";
import AdminBreadcrumbs from "@/components/admin/AdminBreadcrumbs";
import { compareCourseOrder } from "@/lib/courseOrder";
import { getLevelCycle } from "@/lib/constants";
import { errMessage } from "@/lib/safeError";
import ContentHeaderActions from "@/components/admin/content/ContentHeaderActions";
import FolderCards from "@/components/admin/content/FolderCards";
import BulkActions from "@/components/admin/content/BulkActions";
import { useSelection } from "@/components/admin/content/useSelection";
import ContentFiltersBar from "@/components/admin/content/ContentFiltersBar";
import { COURSES_KIND } from "@/components/admin/content/contentKinds";
import { hasNameConflict, nameConflictMessage } from "@/components/admin/content/nameConflict";
import { getStatusBadge } from "@/components/admin/content/statusBadge";
import { openContentPreview } from "@/components/admin/content/openContentPreview";
import { useContentFolders } from "@/components/admin/content/useContentFolders";
import { useContentList } from "@/components/admin/content/useContentList";
import { useContentFolderActions } from "@/components/admin/content/useContentFolderActions";
import { useItemOrder } from "@/components/admin/content/useItemOrder";

import Frozen from "@/components/ui/Frozen";
import CourseGrid from "@/components/admin/CourseGrid";

// Fenêtres d'édition chargées à l'ouverture : la liste s'affiche sans attendre leur code.
const ImportJsonModal = dynamic(() => import("@/components/admin/ImportJsonModal"), { ssr: false });
const CourseFolderModal = dynamic(() => import("@/components/admin/CourseFolderModal"), { ssr: false });
const CourseEditorModal = dynamic(() => import("@/components/admin/CourseEditorModal"), { ssr: false });
export interface Course {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  level: string | null;
  thumbnail_url: string | null;
  status: "published" | "draft" | "archived";
  folder_id: number | null;
  estimated_time: number | null;
  /** Difficulté (easy / medium / hard), saisie dans l'éditeur ; affichée dans l'aperçu et sur la carte. */
  difficulty_level?: string | null;
  /** Rang d'affichage dans le dossier (voir src/lib/courseOrder.ts). */
  chapter_order?: number | null;
  content_json: Chapter[] | null;
  created_at: string;
}

export type Folder = ContentFolder;


/** Bibliothèque de cours admin : le dossier racine + tous les cours (filtres
 * par défaut) arrivent déjà chargés du serveur ; naviguer dans les dossiers,
 * changer un filtre, et tout le CRUD restent des allers-retours client,
 * comme avant. */
export default function AdminCoursesClient({
  initialFolderId,
  initialItems,
  initialAllFolders,
}: {
  initialFolderId: number | null;
  initialItems: Course[];
  initialAllFolders: ContentFolder[];
}) {
  // Recherche et filtres
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cycleFilter, setCycleFilter] = useState("all");

  // Dossiers (navigation, fil d'Ariane, fenêtre de dossier), cours du dossier affiché, actions sur les dossiers
  const folderState = useContentFolders(COURSES_KIND, { initialFolderId, initialAllFolders, folderStatusFilter: statusFilter });
  const {
    currentFolderId, setCurrentFolderId, setAllFolders, folders, breadcrumbs, currentFolderLevel,
    setIsFolderModalOpen, isFolderModalOpen, editingFolder, setEditingFolder, folderFormData, setFolderFormData,
    openNewFolderModal,
  } = folderState;
  const list = useContentList<Course>(COURSES_KIND, {
    initialItems,
    currentFolderId,
    setAllFolders,
    apiFilters: { status: statusFilter },
    cacheKeyParts: [statusFilter],
    skipFirstFetch: statusFilter === "all",
    filterDeps: [statusFilter],
  });
  const { items: courses, setItems: setCourses, loading, reload, showSaved, getFullItem: getFullCourse, trashItem } = list;
  const folderActions = useContentFolderActions(COURSES_KIND, folderState, list);
  const { draggedItemId: draggedCourseId, setDraggedItemId: setDraggedCourseId, handleDragStart, handleSaveFolder, handleBreadcrumbDrop } = folderActions;
  const moveCourse = useItemOrder(COURSES_KIND, { items: courses, setItems: setCourses, compare: compareCourseOrder, orderField: "chapter_order" });

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [currentCourse, setCurrentCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    subject: "Algèbre",
    level: "6eme",
    status: "draft",
    thumbnail_url: "",
    difficulty_level: "medium",
    folder_id: null as number | null,
    content_json: [] as Chapter[],
  });
  const [estimatedTime, setEstimatedTime] = useState(15);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const importCourseFile = async (file: File) => {
    try {
      const data = await importFromJSONFile(file);
      if (data._type && data._type !== "course") {
        alert("Ce fichier n'est pas un cours.");
        return;
      }
      // "_format":"source" (modèle téléchargé, rempli à la main) : les blocs
      // déclaratifs + texte $...$ sont compilés vers le format affiché par le
      // site. Sans ce marqueur, le contenu est déjà compilé :
      // → inchangé.
      let compiledContent = ((data.content_json as Chapter[] | undefined) || []) as Chapter[];
      // Un import CRÉE toujours un nouveau cours. L'identifiant d'un fichier (copie d'un cours existant) n'est jamais repris :
      // avant, il faisait écraser le cours d'origine à l'enregistrement.
      const notices = importIdNotice(data.id, "cours");
      try {
        const { compileHandAuthoredCourse } = await import("@/lib/ai/handAuthoredContent");
        const result = compileHandAuthoredCourse(data);
        compiledContent = result.content;
        notices.push(...result.warnings);
      } catch (compileErr: unknown) {
        alert(`Le contenu du fichier n'a pas pu être compilé : ${errMessage(compileErr)}`);
        return;
      }
      const lessonCount = compiledContent.reduce((n, chapter) => n + (Array.isArray(chapter?.lessons) ? chapter.lessons.length : 0), 0);
      if (lessonCount === 0) {
        alert(`${NO_CONTENT_IMPORTED} "content_json" doit être la liste des chapitres, chacun avec ses "lessons" (voir le modèle téléchargeable).`);
        return;
      }
      if (notices.length > 0) alert(`Importé, mais à vérifier avant d'enregistrer :\n\n- ${notices.join("\n- ")}`);
      setFormData({
        title: data.title || "",
        description: data.description || "",
        subject: data.subject || "Algèbre",
        level: data.level || "6eme",
        status: data.status || "draft",
        thumbnail_url: data.thumbnail_url || "",
        difficulty_level: ["easy", "medium", "hard"].includes(String(data.difficulty_level)) ? String(data.difficulty_level) : "medium",
        folder_id: data.folder_id === undefined ? currentFolderId : Number(data.folder_id),
        content_json: compiledContent,
      });
      setCurrentCourse(null);
      setModalMode("create");
      setIsModalOpen(true);
    } catch (err: unknown) {
      alert(errMessage(err));
    }
  };

  const { areas: subjectAreas, setAreas: setSubjectAreas } = useSubjectAreas();
  const [isAreasEditorOpen, setIsAreasEditorOpen] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);

  // Formules des titres/descriptions : rendues en place, sans masquer la
  // grille (avant, elle passait en opacité 0 à chaque mise à jour : clignotement).
  useKatexIn(gridRef, [loading, courses, searchTerm, currentFolderId]);


  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    setUploading(true);
    const file = e.target.files[0];
    const uploadFormData = new FormData();
    uploadFormData.append("file", file);

    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: uploadFormData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setFormData((prev) => ({ ...prev, thumbnail_url: data.url }));
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Erreur upload inconnue";
      alert("Erreur upload: " + errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (course: Course, win?: Window | null) => {
    await openContentPreview({
      type: "course",
      payload: {
        title: course.title,
        description: course.description || "",
        subject: course.subject || "Algèbre",
        level: course.level || "6eme",
        thumbnail_url: course.thumbnail_url || null,
        estimated_time: course.estimated_time,
        difficulty_level: course.difficulty_level ?? null,
        content_json: course.content_json || [],
      },
      previewPath: "/child/cours/preview",
      win,
      requireId: true,
    });
  };


  const handleOpenModal = (mode: "create" | "edit", course?: Course) => {
    setModalMode(mode);
    if (mode === "edit" && course) {
      setCurrentCourse(course);
      setFormData({
        title: course.title,
        description: course.description || "",
        subject: course.subject || "Algèbre",
        level: course.level || "6eme",
        status: course.status as string,
        thumbnail_url: course.thumbnail_url || "",
        difficulty_level: course.difficulty_level || "medium",
        folder_id: course.folder_id || null,
        content_json: course.content_json || [],
      });
      setEstimatedTime(course.estimated_time ?? 15);
    } else {
      setCurrentCourse(null);
      setEstimatedTime(15);
      setFormData({
        title: "",
        description: "",
        subject: "Algèbre",
        level: currentFolderLevel || "6eme",
        status: "draft",
        thumbnail_url: "",
        difficulty_level: "medium",
        folder_id: currentFolderId, // Default to current folder
        content_json: [],
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (hasNameConflict(formData.title, { folders, items: courses, ignoreItemId: currentCourse?.id })) {
      alert(nameConflictMessage(COURSES_KIND));
      return;
    }


    setIsSubmitting(true);

    try {
      const url = "/api/admin/courses";
      const method = modalMode === "create" ? "POST" : "PUT";

      const body: Partial<Course> & {
        subject: string;
        thumbnail_url: string;
        folder_id: number | null;
        content_json: Chapter[];
        level: string;
      } = {
        title: formData.title,
        description: formData.description,
        subject: formData.subject,
        level: formData.level,
        status: formData.status as "published" | "draft" | "archived",
        thumbnail_url: formData.thumbnail_url,
        folder_id: formData.folder_id,
        estimated_time: estimatedTime,
        difficulty_level: formData.difficulty_level,
        content_json: formData.content_json,
      };

      if (modalMode === "edit" && currentCourse) {
        body.id = currentCourse.id;
      }

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Une erreur est survenue");
      }

      showSaved(result.course);
      setIsModalOpen(false);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Erreur inconnue";
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Une ancienne version a été remise depuis l'historique : ce que l'éditeur affichait n'est plus le contenu enregistré.
  const handleVersionRestored = () => {
    reload();
    setIsModalOpen(false);
  };

  const handleDelete = (course: Course) =>
    trashItem(
      course.id,
      `Le cours "${plainMath(course.title)}" ira dans la corbeille : vous pourrez le restaurer pendant 30 jours. Ses exercices et ses quiz restent dans leur dossier, marqué « Cours supprimé ».`,
    );

  // Ordre des cours et des dossiers réglé avec les flèches : seulement sans recherche ni filtre.
  const canReorderFolders = !searchTerm && cycleFilter === "all" && statusFilter === "all";
  const canReorder = !searchTerm && cycleFilter === "all";

  const filteredFolders = folders.filter(
    (folder) =>
      folder.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (cycleFilter === "all" ||
        currentFolderId !== null ||
        getLevelCycle(folder.grade_level) === cycleFilter),
  );


  const filteredCourses = courses.filter((course) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch =
      (course.title?.toLowerCase() || "").includes(searchLower) ||
      (course.description?.toLowerCase() || "").includes(searchLower) ||
      (course.subject?.toLowerCase() || "").includes(searchLower);
    const matchesCycle =
      cycleFilter === "all" || getLevelCycle(course.level) === cycleFilter;
    return matchesSearch && matchesCycle;
  }).sort(compareCourseOrder);

  const selection = useSelection(currentFolderId, filteredCourses);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={BookOpen}
        title="Gestion des cours"
        subtitle="Organisez vos cours dans des dossiers et sous-dossiers"
        actions={
          <ContentHeaderActions
            area="courses"
            itemLabel="Cours"
            onNewItem={() => handleOpenModal("create")}
            onNewFolder={openNewFolderModal}
            onImport={() => setShowImportModal(true)}
            onRestored={reload}
          />
        }
      />


      {/* Fil d'Ariane — dérivé en mémoire, boutons liquid glass */}
      <AdminBreadcrumbs
        crumbs={breadcrumbs}
        currentFolderId={currentFolderId}
        onNavigate={(id) => { setCurrentFolderId(id); setSearchTerm(""); }}
        onDropOnto={handleBreadcrumbDrop}
      />

      {/* Filters & Search */}
      <ContentFiltersBar
        searchPlaceholder="Rechercher un cours..."
        search={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        cycleFilter={cycleFilter}
        onCycleChange={setCycleFilter}
      />


      {/* Content Grid */}
      <Frozen when={isModalOpen}>
      <CourseGrid
        selection={selection}
        folderCards={<FolderCards kind={COURSES_KIND} state={folderState} list={list} actions={folderActions} visible={filteredFolders} canReorder={canReorderFolders} onOpened={() => setSearchTerm("")} />}
        hasFolders={filteredFolders.length > 0}
        gridRef={gridRef} loading={loading} filteredCourses={filteredCourses} handleDragStart={handleDragStart} setDraggedCourseId={setDraggedCourseId} draggedCourseId={draggedCourseId} getStatusBadge={getStatusBadge} canReorder={canReorder} moveCourse={moveCourse} getFullCourse={getFullCourse} handlePreview={handlePreview} handleOpenModal={handleOpenModal} handleDelete={handleDelete} openNewFolderModal={openNewFolderModal}
      />
      </Frozen>
      <BulkActions kind={COURSES_KIND} state={folderState} list={list} selection={selection} />

      {/* Create Course Modal */}
      {isAreasEditorOpen && <SubjectAreasEditor areas={subjectAreas} onSaved={setSubjectAreas} onClose={() => setIsAreasEditorOpen(false)} />}

      {isModalOpen && <CourseEditorModal modalMode={modalMode} setIsModalOpen={setIsModalOpen} handleSubmit={handleSubmit} formData={formData} setFormData={setFormData} setIsAreasEditorOpen={setIsAreasEditorOpen} subjectAreas={subjectAreas} currentFolderLevel={currentFolderLevel} estimatedTime={estimatedTime} setEstimatedTime={setEstimatedTime} uploading={uploading} handleFileUpload={handleFileUpload} isSubmitting={isSubmitting} historyId={currentCourse?.id} onVersionRestored={handleVersionRestored} />}

      {/* Create Folder Modal */}
      {isFolderModalOpen && <CourseFolderModal editingFolder={editingFolder} setIsFolderModalOpen={setIsFolderModalOpen} setEditingFolder={setEditingFolder} setFolderFormData={setFolderFormData} handleSaveFolder={handleSaveFolder} folderFormData={folderFormData} />}

      {showImportModal && (
        <ImportJsonModal
          onClose={() => setShowImportModal(false)}
          onFileLoaded={(file) => {
            void importCourseFile(file);
            setShowImportModal(false);
          }}
          label="cours"
          template={COURSE_JSON_TEMPLATE}
          templateFilename="modele_cours.json"
        />
      )}
    </div>
  );
}
