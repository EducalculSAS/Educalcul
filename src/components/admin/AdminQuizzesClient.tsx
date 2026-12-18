"use client";

import TrashButton from "@/components/admin/TrashButton";
import dynamic from "next/dynamic";
import { compareDisplayOrder } from "@/lib/contentOrder";
import { useState, useEffect } from "react";
import { type ContentFolder } from "@/lib/contentFoldersClient";
import { importFromJSONFile, importIdNotice, NO_CONTENT_IMPORTED } from "@/lib/jsonIO";
import { QUIZ_JSON_TEMPLATE } from "@/lib/jsonTemplates";
import type { QuizGenParams } from "@/components/admin/QuizGeneratorModal";
import { useContentGenerations } from "@/contexts/ContentGenerationsContext";
import { Question } from "@/components/admin/QuizBuilder";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminBreadcrumbs from "@/components/admin/AdminBreadcrumbs";
import GlassButton from "@/components/ui/GlassButton";
import { Plus, FileText } from "lucide-react";
import { getLevelCycle } from "@/lib/constants";
import { errMessage } from "@/lib/safeError";
import ContentAiError from "@/components/admin/content/ContentAiError";
import ContentFiltersBar from "@/components/admin/content/ContentFiltersBar";
import { NewFolderButton, AiGenerateButton, ImportJsonButton } from "@/components/admin/content/ContentHeaderButtons";
import { QUIZZES_KIND } from "@/components/admin/content/contentKinds";
import { hasNameConflict, nameConflictMessage } from "@/components/admin/content/nameConflict";
import { getStatusBadge } from "@/components/admin/content/statusBadge";
import { openContentPreview } from "@/components/admin/content/openContentPreview";
import { useContentFolders } from "@/components/admin/content/useContentFolders";
import { useContentList } from "@/components/admin/content/useContentList";
import { useContentFolderActions } from "@/components/admin/content/useContentFolderActions";
import { useItemOrder } from "@/components/admin/content/useItemOrder";

import QuizGrid from "@/components/admin/QuizGrid";

// Fenêtres d'édition et de génération chargées à l'ouverture : la liste s'affiche sans attendre leur code.
const QuizGeneratorModal = dynamic(() => import("@/components/admin/QuizGeneratorModal"), { ssr: false });
const ImportJsonModal = dynamic(() => import("@/components/admin/ImportJsonModal"), { ssr: false });
const QuizEditorModal = dynamic(() => import("@/components/admin/QuizEditorModal"), { ssr: false });
const QuizFolderModal = dynamic(() => import("@/components/admin/QuizFolderModal"), { ssr: false });
export interface Quiz {
  id: string;
  display_order?: number | null;
  title: string;
  description: string | null;
  course_id: string | null;
  folder_id: number | null;
  time_limit_minutes: number | null;
  /** Durée estimée (minutes), affichée dans l'aperçu et la page du quiz. */
  estimated_time?: number | null;
  min_score_percent: number | null;
  status: "published" | "draft" | "archived";
  type: string | null;
  difficulty_level: string | null;
  level: string | null;
  max_attempts: number | null;
  grading_type: string | null;
  thumbnail_filename: string | null;
  content_json: Question[] | null;
  created_at: string;
  // relations
  courses?: { title: string };
  quiz_folders?: { name: string; color: string };
}

export interface Course {
  id: string;
  title: string;
  level?: string | null;
}

export type QuizFolder = ContentFolder;

/** Bibliothèque de quiz admin : le dossier racine + tous les quiz (filtres
 * par défaut) arrivent déjà chargés du serveur ; naviguer dans les dossiers,
 * changer un filtre, et tout le CRUD restent des allers-retours client,
 * comme avant. */
export default function AdminQuizzesClient({
  initialFolderId,
  initialItems,
  initialAllFolders,
  initialCourses,
}: {
  initialFolderId: number | null;
  initialItems: Quiz[];
  initialAllFolders: ContentFolder[];
  initialCourses: Course[];
}) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);

  // Recherche et filtres
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [cycleFilter, setCycleFilter] = useState("all");

  // Dossiers (navigation, fil d'Ariane, fenêtre de dossier), quiz du dossier affiché, actions sur les dossiers
  const folderState = useContentFolders(QUIZZES_KIND, { initialFolderId, initialAllFolders, folderStatusFilter: statusFilter });
  const {
    currentFolderId, setCurrentFolderId, setAllFolders, folders, breadcrumbs, subfolderCounts, currentFolderLevel,
    setIsFolderModalOpen, isFolderModalOpen, editingFolder, setEditingFolder, folderFormData, setFolderFormData,
    openNewFolderModal,
  } = folderState;
  const { items: quizzes, setItems: setQuizzes, loading, reload, getFullItem: getFullQuiz, trashItem } = useContentList<Quiz>(QUIZZES_KIND, {
    initialItems,
    currentFolderId,
    setAllFolders,
    apiFilters: { status: statusFilter, course_id: courseFilter },
    cacheKeyParts: [statusFilter, courseFilter, difficultyFilter],
    postFilter: (items) => (difficultyFilter !== "all" ? items.filter((q) => q.difficulty_level === difficultyFilter) : items),
    skipFirstFetch: statusFilter === "all" && courseFilter === "all" && difficultyFilter === "all",
    filterDeps: [statusFilter, courseFilter, difficultyFilter],
  });
  const {
    draggedItemId: draggedQuizId, setDraggedItemId: setDraggedQuizId, dragOverFolderId,
    handleSaveFolder, handleDeleteFolder, moveFolder,
    handleDragStart, handleFolderDragStart, handleDragOver, handleDragLeave, handleDrop, handleBreadcrumbDrop,
  } = useContentFolderActions(QUIZZES_KIND, folderState, quizzes, () => reload());
  const moveItem = useItemOrder(QUIZZES_KIND, { items: quizzes, setItems: setQuizzes, compare: compareDisplayOrder, orderField: "display_order" });


  const [showImportModal, setShowImportModal] = useState(false);

  const processImportFile = async (file: File) => {
    try {
      const data = await importFromJSONFile(file);
      if (data._type && data._type !== "quiz") { alert("Ce fichier n'est pas un quiz."); return; }
      let compiledContent = ((data.content_json as Question[] | undefined) || []) as Question[];
      // Un import CRÉE toujours un nouveau quiz. L'identifiant d'un fichier (export d'un quiz existant) n'est jamais repris :
      // avant, il faisait écraser le quiz d'origine à l'enregistrement.
      const notices = importIdNotice(data.id, "quiz");
      try {
        const { compileHandAuthoredQuiz } = await import("@/lib/ai/handAuthoredContent");
        const result = compileHandAuthoredQuiz(data);
        compiledContent = result.content;
        notices.push(...result.warnings);
      } catch (compileErr: unknown) {
        alert(`Le contenu du fichier n'a pas pu être compilé : ${errMessage(compileErr)}`);
        return;
      }
      if (compiledContent.length === 0) {
        alert(`${NO_CONTENT_IMPORTED} "content_json" doit être la liste des questions du quiz (voir le modèle téléchargeable).`);
        return;
      }
      if (notices.length > 0) alert(`Importé, mais à vérifier avant d'enregistrer :\n\n- ${notices.join("\n- ")}`);
      setFormData({
        title: data.title || "",
        description: data.description || "",
        course_id: String(data.course_id ?? ""),
        folder_id: data.folder_id ?? "",
        time_limit_minutes: data.time_limit_minutes || data.time_limit || 0,
        min_score_percent: data.min_score_percent || 0,
        difficulty_level: (data.difficulty_level || "medium") as "easy" | "medium" | "hard",
        type: data.type || "standard",
        level: data.level || "6eme",
        grading_type: data.grading_type || "auto",
        max_attempts: data.max_attempts || 0,
        status: data.status || "draft",
        thumbnail_filename: "",
        content_json: compiledContent,
      });
      setQuizEstimatedTime(data.estimated_time ?? 15);
      setEditingQuiz(null);
      setIsModalOpen(true);
    } catch (err: unknown) { alert(errMessage(err)); }
  };

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    course_id: "",
    folder_id: "" as string | number,
    time_limit_minutes: 0,
    min_score_percent: 0,
    difficulty_level: "medium",
    type: "standard",
    level: "6eme",
    grading_type: "auto",
    max_attempts: 0,
    status: "draft",
    thumbnail_filename: "",
    content_json: [] as Question[],
  });
  const [quizEstimatedTime, setQuizEstimatedTime] = useState(15);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  // AI Generation state
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const { startGeneration } = useContentGenerations();

  useEffect(() => {
    fetchInitialData();
  }, []);


  async function fetchInitialData() {
    try {
      const coursesRes = await fetch("/api/admin/courses");
      const coursesData = await coursesRes.json();

      if (coursesRes.ok) setCourses(coursesData);
    } catch (error) {
      console.error("Error loading initial data:", error);
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    setUploading(true);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "uploads/quiz_thumbnails");

    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed");

      const filename = result.url.split("/").pop();
      setFormData((prev) => ({ ...prev, thumbnail_filename: filename }));
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Erreur upload inconnue";
      alert("Erreur upload: " + errorMessage);
    } finally {
      setUploading(false);
    }
  };

  // Génération en arrière-plan (même architecture que les cours/exercices) :
  // ferme le formulaire immédiatement et laisse le widget global (haut à
  // droite) suivre la progression — plus d'étape de validation manuelle, le
  // quiz final s'enregistre directement en brouillon.
  const handleAiGenerate = (params: QuizGenParams) => {
    setIsAiModalOpen(false);
    startGeneration("quiz", {
      linkedCourseId: params.linkedCourseId || null,
      subject: params.subject,
      level: currentFolderLevel || params.level || "6eme",
      difficulty: params.difficulty,
      questionCount: params.questionCount,
      instructions: params.instructions,
      folder_id: currentFolderId || null,
    }).then((id) => {
      if (!id) setAiError("Impossible de démarrer la génération. Réessaie.");
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (hasNameConflict(formData.title, { folders, items: quizzes, ignoreItemId: editingQuiz?.id })) {
      alert(nameConflictMessage(QUIZZES_KIND));
      return;
    }


    setIsSubmitting(true);

    try {
      const url = "/api/admin/quizzes";
      const method = editingQuiz ? "PUT" : "POST";
      const body = {
        ...formData,
        id: editingQuiz?.id,
        estimated_time: quizEstimatedTime,
        // Ensure numbers are numbers
        time_limit_minutes: formData.time_limit_minutes
          ? parseInt(String(formData.time_limit_minutes))
          : null,
        min_score_percent: formData.min_score_percent
          ? parseInt(String(formData.min_score_percent))
          : null,
        max_attempts: formData.max_attempts
          ? parseInt(String(formData.max_attempts))
          : null,
        // Handle empty strings for optional IDs
        course_id: formData.course_id || null,
        folder_id: formData.folder_id || null,
      };

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Une erreur est survenue");

      setIsModalOpen(false);
      reload();
      setFormData({
        title: "",
        description: "",
        course_id: "",
        folder_id: currentFolderId || "",
        time_limit_minutes: 0,
        min_score_percent: 0,
        difficulty_level: "medium",
        type: "standard",
        level: currentFolderLevel || "6eme",
        grading_type: "auto",
        max_attempts: 0,
        status: "draft",
        thumbnail_filename: "",
        content_json: [],
      });
      setEditingQuiz(null);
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
    setIsModalOpen(false);
    reload();
    setEditingQuiz(null);
  };

  const handleDelete = (id: string) =>
    trashItem(id, "Ce quiz ira dans la corbeille : tu pourras le restaurer pendant 30 jours.");

  const handlePreview = async (quiz: Quiz, win?: Window | null) => {
    await openContentPreview({
      type: "quiz",
      payload: {
        title: quiz.title,
        description: quiz.description || "",
        course_id: quiz.course_id || "",
        folder_id: quiz.folder_id || "",
        time_limit_minutes: quiz.time_limit_minutes || 0,
        estimated_time: quiz.estimated_time ?? null,
        min_score_percent: quiz.min_score_percent || 0,
        difficulty_level: quiz.difficulty_level || "medium",
        type: quiz.type || "standard",
        level: quiz.level || "6eme",
        grading_type: quiz.grading_type || "auto",
        max_attempts: quiz.max_attempts || 0,
        status: quiz.status,
        thumbnail_filename: quiz.thumbnail_filename || "",
        content_json: quiz.content_json || [],
      },
      previewPath: "/child/quiz/preview",
      win,
    });
  };


  const handleOpenModal = (quiz: Quiz | null = null) => {
    if (quiz) {
      setEditingQuiz(quiz);
      setFormData({
        title: quiz.title,
        description: quiz.description || "",
        course_id: quiz.course_id || "",
        folder_id: quiz.folder_id || "",
        time_limit_minutes: quiz.time_limit_minutes || 0,
        min_score_percent: quiz.min_score_percent || 0,
        difficulty_level: quiz.difficulty_level || "medium",
        type: quiz.type || "standard",
        level: quiz.level || "6eme",
        grading_type: quiz.grading_type || "auto",
        max_attempts: quiz.max_attempts || 0,
        status: quiz.status,
        thumbnail_filename: quiz.thumbnail_filename || "",
        content_json: quiz.content_json || [],
      });
    } else {
      setEditingQuiz(null);
      setFormData({
        title: "",
        description: "",
        course_id: "",
        folder_id: currentFolderId || "",
        time_limit_minutes: 0,
        min_score_percent: 0,
        difficulty_level: "medium",
        type: "standard",
        level: currentFolderLevel || "6eme",
        grading_type: "auto",
        max_attempts: 0,
        status: "draft",
        thumbnail_filename: "",
        content_json: [],
      });
    }
    fetchInitialData();
    setIsModalOpen(true);
  };

  const filteredQuizzes = quizzes.filter(
    (quiz) =>
      (quiz.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (quiz.description &&
          quiz.description.toLowerCase().includes(searchQuery.toLowerCase()))) &&
      (cycleFilter === "all" || getLevelCycle(quiz.level) === cycleFilter)
  ).sort(compareDisplayOrder);

  // Ordre des quiz et des dossiers réglé avec les flèches : seulement sans recherche ni filtre.
  const canReorder = !searchQuery && cycleFilter === "all" && statusFilter === "all" && courseFilter === "all" && difficultyFilter === "all";
  const canReorderFolders = !searchQuery && cycleFilter === "all" && statusFilter === "all";

  const filteredFolders = folders.filter(
    (folder) =>
      folder.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      (cycleFilter === "all" ||
        currentFolderId !== null ||
        getLevelCycle(folder.grade_level) === cycleFilter)
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={FileText}
        title="Gestion des quiz"
        subtitle="Gérez les quiz, les questions et leur organisation"
        actions={
          <>
            <NewFolderButton onClick={openNewFolderModal} />
            <AiGenerateButton onClick={() => setIsAiModalOpen(true)} />
            <ImportJsonButton onClick={() => setShowImportModal(true)} />
            <TrashButton area="quizzes" onRestored={() => reload(true)} />

            <GlassButton
              size="sm"
              variant="navy"
              onClick={() => {
                setEditingQuiz(null);
                setFormData({
                  title: "",
                  description: "",
                  course_id: "",
                  folder_id: currentFolderId || "",
                  time_limit_minutes: 0,
                  min_score_percent: 0,
                  difficulty_level: "medium",
                  type: "standard",
                  level: currentFolderLevel || "6eme",
                  grading_type: "auto",
                  max_attempts: 0,
                  status: "draft",
                  thumbnail_filename: "",
                  content_json: [],
                });
                fetchInitialData();
                setIsModalOpen(true);
              }}
            >
              <Plus size={18} />
              Nouveau quiz
            </GlassButton>
          </>
        }
      />

      {/* Fil d'Ariane — dérivé en mémoire, boutons liquid glass */}
      <AdminBreadcrumbs
        crumbs={breadcrumbs}
        currentFolderId={currentFolderId}
        onNavigate={(id) => { setCurrentFolderId(id); setSearchQuery(""); }}
        onDropOnto={handleBreadcrumbDrop}
      />

      {/* Filters */}
      <ContentFiltersBar
        searchPlaceholder="Rechercher un quiz..."
        searchIconSize={20}
        search={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        cycleFilter={cycleFilter}
        onCycleChange={setCycleFilter}
        difficulty={{ value: difficultyFilter, onChange: setDifficultyFilter }}
        course={{ value: courseFilter, onChange: setCourseFilter, courses }}
      />


      {/* Quiz Grid */}
      <QuizGrid loading={loading} filteredFolders={filteredFolders} handleFolderDragStart={handleFolderDragStart} handleDragOver={handleDragOver} handleDragLeave={handleDragLeave} handleDrop={handleDrop} setCurrentFolderId={setCurrentFolderId} setSearchQuery={setSearchQuery} dragOverFolderId={dragOverFolderId} canReorderFolders={canReorderFolders} folders={folders} moveFolder={moveFolder} setEditingFolder={setEditingFolder} setFolderFormData={setFolderFormData} setIsFolderModalOpen={setIsFolderModalOpen} handleDeleteFolder={handleDeleteFolder} currentFolderId={currentFolderId} subfolderCounts={subfolderCounts} filteredQuizzes={filteredQuizzes} handleDragStart={handleDragStart} setDraggedQuizId={setDraggedQuizId} draggedQuizId={draggedQuizId} getStatusBadge={getStatusBadge} canReorder={canReorder} moveItem={moveItem} getFullQuiz={getFullQuiz} handlePreview={handlePreview} handleOpenModal={handleOpenModal} handleDelete={handleDelete} />

      {/* Folder Creation/Edit Modal */}
      {isFolderModalOpen && <QuizFolderModal editingFolder={editingFolder} setIsFolderModalOpen={setIsFolderModalOpen} setEditingFolder={setEditingFolder} setFolderFormData={setFolderFormData} handleSaveFolder={handleSaveFolder} folderFormData={folderFormData} />}

      {/* Inline AI error */}
      {aiError && <ContentAiError message={aiError} onClose={() => setAiError(null)} />}


      {/* Modal AI Generator */}
      {isAiModalOpen && (
        <QuizGeneratorModal
          onGenerate={handleAiGenerate}
          onClose={() => setIsAiModalOpen(false)}
          defaultLevel={currentFolderLevel || undefined}
        />
      )}

      {/* Modal Création/Édition */}
      {isModalOpen && <QuizEditorModal editingQuiz={editingQuiz} setIsModalOpen={setIsModalOpen} handleSubmit={handleSubmit} formData={formData} setFormData={setFormData} courses={courses} folders={folders} uploading={uploading} handleFileUpload={handleFileUpload} currentFolderLevel={currentFolderLevel} quizEstimatedTime={quizEstimatedTime} setQuizEstimatedTime={setQuizEstimatedTime} handlePreview={handlePreview} isSubmitting={isSubmitting} onVersionRestored={handleVersionRestored} />}





      {/* Preview Modal removed in favor of tab-based preview */}

      {showImportModal && (
        <ImportJsonModal
          label="quiz"
          onClose={() => setShowImportModal(false)}
          onFileLoaded={processImportFile}
          template={QUIZ_JSON_TEMPLATE}
          templateFilename="modele_quiz.json"
        />
      )}
    </div>
  );
}
