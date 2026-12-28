"use client";

import { compareDisplayOrder } from "@/lib/contentOrder";
import dynamic from "next/dynamic";
import { useState, useEffect, useRef } from "react";
import { type ContentFolder } from "@/lib/contentFoldersClient";
import DifficultyBadge from "@/components/DifficultyBadge";
import type { ExerciseGenParams } from "@/components/admin/ExerciseGeneratorModal";
import TrashButton from "@/components/admin/TrashButton";
import type { ExerciseFromPhotoParams } from "@/components/admin/ExerciseFromPhotoModal";
import { useContentGenerations } from "@/contexts/ContentGenerationsContext";
import { Page } from "@/components/admin/ExerciseBuilder";
import { ExamSubjectContext } from "@/components/admin/builder/examSubjectContext";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminBreadcrumbs from "@/components/admin/AdminBreadcrumbs";
import GlassButton from "@/components/ui/GlassButton";
import { Plus, GraduationCap, Camera, Layers } from "lucide-react";
import { getLevelCycle } from "@/lib/constants";
import { importFromJSONFile, importIdNotice, NO_CONTENT_IMPORTED } from "@/lib/jsonIO";
import { EXERCISE_JSON_TEMPLATE } from "@/lib/jsonTemplates";
import { errMessage } from "@/lib/safeError";
import ContentAiError from "@/components/admin/content/ContentAiError";
import ContentFiltersBar from "@/components/admin/content/ContentFiltersBar";
import { NewFolderButton, AiGenerateButton, ImportJsonButton } from "@/components/admin/content/ContentHeaderButtons";
import { EXERCISES_KIND } from "@/components/admin/content/contentKinds";
import { hasNameConflict, nameConflictMessage } from "@/components/admin/content/nameConflict";
import { getStatusBadge } from "@/components/admin/content/statusBadge";
import { openContentPreview } from "@/components/admin/content/openContentPreview";
import { useContentFolders } from "@/components/admin/content/useContentFolders";
import { useContentList } from "@/components/admin/content/useContentList";
import { useContentFolderActions } from "@/components/admin/content/useContentFolderActions";
import { useItemOrder } from "@/components/admin/content/useItemOrder";

import ExerciseGrid from "@/components/admin/ExerciseGrid";

// Fenêtres d'édition et de génération chargées à l'ouverture : la liste s'affiche sans attendre leur code.
const ExerciseGeneratorModal = dynamic(() => import("@/components/admin/ExerciseGeneratorModal"), { ssr: false });
const ExerciseBatchModal = dynamic(() => import("@/components/admin/ExerciseBatchModal"), { ssr: false });
const ExerciseFromPhotoModal = dynamic(() => import("@/components/admin/ExerciseFromPhotoModal"), { ssr: false });
const ImportJsonModal = dynamic(() => import("@/components/admin/ImportJsonModal"), { ssr: false });
const ExerciseEditorModal = dynamic(() => import("@/components/admin/ExerciseEditorModal"), { ssr: false });
const ExerciseFolderModal = dynamic(() => import("@/components/admin/ExerciseFolderModal"), { ssr: false });

export interface Exercise {
  id: string;
  display_order?: number | null;
  title: string;
  question: string | null; // Description in UI
  course_id: string | null;
  folder_id: number | null;
  difficulty_level: "easy" | "medium" | "hard" | null;
  type: string | null;
  /** « examen » = sujet d'examen ; absent tant que la ligne n'a pas été relue. */
  category?: string | null;
  level: string | null;
  grading_type: "auto" | "ai" | "manual" | null;
  status: "published" | "draft" | "archived";
  thumbnail_url?: string | null;
  time_limit: number | null;
  time_limit_minutes: number | null;
  estimated_time: number | null;
  min_score_percent: number | null;
  max_attempts: number | null;
  created_at: string;
  content_json: Page[] | null;
  // relations
  courses?: { title: string };
  exercise_folders?: { name: string; color: string };
}

export interface Course {
  id: string;
  title: string;
  level?: string | null;
}

export type ExerciseFolder = ContentFolder;

export interface ExerciseFormData {
  title: string;
  description: string;
  course_id: string;
  folder_id: string | number;
  difficulty_level: "easy" | "medium" | "hard";
  type: string;
  category?: string | null;
  level: string;
  grading_type: "auto" | "ai" | "manual";
  status: "published" | "draft" | "archived";
  thumbnail_url: string;
  time_limit: number;
  time_limit_minutes: number;
  estimated_time?: number;
  min_score_percent: number;
  max_attempts: number;
  content_json: Page[];
}


/** Bibliothèque d'exercices admin : le dossier racine + tous les exercices
 * (filtres par défaut) arrivent déjà chargés du serveur ; naviguer dans les
 * dossiers, changer un filtre, et tout le CRUD restent des allers-retours
 * client, comme avant. */
export default function AdminExercisesClient({
  initialFolderId,
  initialItems,
  initialAllFolders,
  initialCourses,
}: {
  initialFolderId: number | null;
  initialItems: Exercise[];
  initialAllFolders: ContentFolder[];
  initialCourses: Course[];
}) {
  const [courses, setCourses] = useState<Course[]>(initialCourses);

  // Recherche et filtres
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
  const [cycleFilter, setCycleFilter] = useState<string>("all");

  // Dossiers (navigation, fil d'Ariane, fenêtre de dossier), exercices du dossier affiché, actions sur les dossiers
  const folderState = useContentFolders(EXERCISES_KIND, { initialFolderId, initialAllFolders });
  const {
    currentFolderId, setCurrentFolderId, setAllFolders, folders, breadcrumbs, subfolderCounts, currentFolderLevel,
    setIsFolderModalOpen, isFolderModalOpen, editingFolder, setEditingFolder, folderFormData, setFolderFormData,
    openNewFolderModal,
  } = folderState;
  const { items: exercises, setItems: setExercises, loading, reload, getFullItem: getFullExercise, trashItem } = useContentList<Exercise>(EXERCISES_KIND, {
    initialItems,
    currentFolderId,
    setAllFolders,
    apiFilters: { status: statusFilter, course_id: courseFilter },
    cacheKeyParts: [statusFilter, courseFilter, difficultyFilter],
    postFilter: (items) => (difficultyFilter !== "all" ? items.filter((ex) => ex.difficulty_level === difficultyFilter) : items),
    skipFirstFetch: statusFilter === "all" && courseFilter === "all" && difficultyFilter === "all",
    filterDeps: [statusFilter, courseFilter, difficultyFilter],
  });
  const {
    setDraggedItemId: setDraggedExerciseId, dragOverFolderId,
    handleSaveFolder, handleDeleteFolder, moveFolder,
    handleDragStart, handleFolderDragStart, handleDragOver, handleDragLeave, handleDrop, handleBreadcrumbDrop,
  } = useContentFolderActions(EXERCISES_KIND, folderState, exercises, () => reload());
  const moveItem = useItemOrder(EXERCISES_KIND, { items: exercises, setItems: setExercises, compare: compareDisplayOrder, orderField: "display_order" });


  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [formData, setFormData] = useState<ExerciseFormData>({
    title: "",
    description: "", // Maps to question column
    course_id: "",
    folder_id: "",
    difficulty_level: "medium",
    type: "standard",
    level: "6eme",
    grading_type: "auto",
    status: "draft",
    thumbnail_url: "",
    time_limit: 0,
    time_limit_minutes: 0,
    estimated_time: 15,
    min_score_percent: 0,
    max_attempts: 0,
    content_json: [] as Page[],
  });
  // Catégorie à l'ouverture de l'éditeur : rendue quand on désactive « Sujet d'examen », et non renvoyée si rien ne change.
  const [originalCategory, setOriginalCategory] = useState<string | null>(null);
  const examSubject = {
    checked: formData.category === "examen",
    onChange: (on: boolean) =>
      setFormData((prev) => ({ ...prev, category: on ? "examen" : originalCategory === "examen" ? null : originalCategory })),
  };
  // La liste préchargée peut ne pas porter la catégorie : on la relit alors.
  const readCategory = async (exercise: Exercise): Promise<string | null> => {
    if (exercise.category !== undefined) return exercise.category;
    try {
      const res = await fetch(`/api/admin/exercises?id=${exercise.id}`);
      if (res.ok) return (await res.json()).category ?? null;
    } catch {
      // Sans réponse : réglage affiché désactivé, et la catégorie en base n'est pas touchée.
    }
    return null;
  };
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const processImportFile = async (file: File) => {
    try {
      const data = await importFromJSONFile(file);
      if (data._type && data._type !== "exercise") { alert("Ce fichier n'est pas un exercice."); return; }
      let compiledContent = ((data.content_json as Page[] | undefined) || []) as Page[];
      // Un import CRÉE toujours un nouvel exercice. L'identifiant d'un fichier (export d'un exercice existant) n'est jamais repris :
      // avant, il faisait écraser l'exercice d'origine à l'enregistrement.
      const notices = importIdNotice(data.id, "exercice");
      try {
        const { compileHandAuthoredExercise } = await import("@/lib/ai/handAuthoredContent");
        const result = compileHandAuthoredExercise(data);
        compiledContent = result.content;
        notices.push(...result.warnings);
      } catch (compileErr: unknown) {
        alert(`Le contenu du fichier n'a pas pu être compilé : ${errMessage(compileErr)}`);
        return;
      }
      const questionCount = compiledContent.reduce((n, page) => n + (Array.isArray(page?.blocks) ? page.blocks.length : 0), 0);
      if (questionCount === 0) {
        alert(`${NO_CONTENT_IMPORTED} Chaque page de "content_json" doit avoir une liste "blocks" avec au moins une question (voir le modèle téléchargeable).`);
        return;
      }
      if (notices.length > 0) alert(`Importé, mais à vérifier avant d'enregistrer :\n\n- ${notices.join("\n- ")}`);
      setOriginalCategory(null);
      setFormData({
        category: typeof data.category === "string" ? data.category : null,
        title: data.title || "",
        description: data.description || "",
        course_id: String(data.course_id ?? ""),
        difficulty_level: (data.difficulty_level || "medium") as "easy" | "medium" | "hard",
        type: data.type || "standard",
        level: data.level || "6eme",
        grading_type: data.grading_type || "auto",
        status: data.status || "draft",
        thumbnail_url: data.thumbnail_url || "",
        folder_id: data.folder_id ?? "",
        time_limit: data.time_limit || 0,
        time_limit_minutes: data.time_limit_minutes || 0,
        min_score_percent: data.min_score_percent || 0,
        max_attempts: data.max_attempts || 0,
        content_json: compiledContent,
      });
      setEditingExercise(null);
      setIsModalOpen(true);
    } catch (err: unknown) { alert(errMessage(err)); }
  };

  // AI Generation state
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const { startGeneration, generations, minimize } = useContentGenerations();
  const generationsRef = useRef(generations);
  generationsRef.current = generations;

  // Lot de photos : lance la génération puis attend qu'elle se termine (une seule à la fois : le plan gratuit
  // de Mistral refuse les appels en rafale). Renvoie un message d'erreur, ou null si l'exercice est créé.
  const generateAndWait = async (params: ExerciseFromPhotoParams): Promise<string | null> => {
    const id = await startGeneration("exercise", {
      exerciseType: params.exerciseType,
      blockType: params.blockType,
      linkedCourseId: null,
      subject: params.subject,
      level: currentFolderLevel || params.level || "6eme",
      difficulty: params.difficulty,
      questionCount: params.questionCount,
      subjectArea: params.subjectArea,
      instructions: params.instructions,
      folder_id: currentFolderId || null,
      sourceExercise: params.sourceExercise,
      sourceQuestionCount: params.sourceQuestionCount,
      sourceFigureDescription: params.sourceFigureDescription,
      copyMode: params.copyMode,
      sourceFigures: params.sourceFigures,
    });
    if (!id) return "Impossible de démarrer la génération.";
    minimize();
    for (let waited = 0; waited < 20 * 60_000; waited += 1_500) {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      const g = generationsRef.current.find((x) => x.id === id);
      if (!g) return "Génération retirée de la liste.";
      if (g.status === "done") return null;
      if (g.status === "error") return g.error || "Erreur de génération.";
      if (g.status === "cancelled") return "Génération annulée.";
    }
    return "Délai dépassé.";
  };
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
    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("folder", "uploads/exercise_thumbnails");

    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formDataUpload,
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed");

      // Store the full URL or relative path as per PHP logic preference
      // Here we store relative path /uploads/...
      setFormData((prev) => ({ ...prev, thumbnail_url: result.url }));
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Erreur upload inconnue";
      alert("Erreur upload: " + errorMessage);
    } finally {
      setUploading(false);
    }
  };

  // Duplique un exercice (brouillon, titre « … (copie) ») : même contenu, nouveaux identifiants côté base.
  const duplicateExercise = async (exercise: Exercise) => {
    const full = await getFullExercise(exercise);
    const taken = new Set(exercises.map((e) => e.title.trim().toLowerCase()));
    let title = `${full.title} (copie)`;
    for (let n = 2; taken.has(title.trim().toLowerCase()); n++) title = `${full.title} (copie ${n})`;
    try {
      const res = await fetch("/api/admin/exercises", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: full.question || "",
          course_id: full.course_id || null,
          difficulty_level: full.difficulty_level,
          type: full.type,
          category: await readCategory(full),
          level: full.level,
          status: "draft",
          folder_id: full.folder_id || null,
          thumbnail_url: full.thumbnail_url || "",
          content_json: full.content_json ?? [],
          time_limit: full.time_limit || null,
          min_score_percent: full.min_score_percent || null,
          max_attempts: full.max_attempts || null,
        }),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || "Duplication impossible.");
      reload(true);
    } catch (err: unknown) {
      alert(errMessage(err));
    }
  };

  const handlePreview = async (exercise: Exercise, win?: Window | null) => {
    await openContentPreview({
      type: "exercise",
      payload: {
        title: exercise.title,
        description: exercise.question || "",
        course_id: exercise.course_id || "",
        folder_id: exercise.folder_id || "",
        difficulty_level: exercise.difficulty_level || "medium",
        type: exercise.type || "standard",
        level: exercise.level || "6eme",
        grading_type: exercise.grading_type || "auto",
        status: exercise.status,
        thumbnail_url: exercise.thumbnail_url || "",
        time_limit: exercise.time_limit || 0,
        time_limit_minutes: exercise.time_limit_minutes || 0,
        estimated_time: exercise.estimated_time,
        min_score_percent: exercise.min_score_percent || 0,
        max_attempts: exercise.max_attempts || 0,
        content_json: exercise.content_json || [],
      },
      previewPath: "/child/exercises/preview",
      win,
    });
  };


  // Génération en arrière-plan (même architecture que les cours) : ferme le
  // formulaire immédiatement et laisse le widget global (haut à droite)
  // suivre la progression — plus d'étape de validation manuelle, l'exercice
  // final s'enregistre directement en brouillon.
  const handleAiGenerate = (params: ExerciseGenParams) => {
    setIsAiModalOpen(false);
    startGeneration("exercise", {
      exerciseType: params.exerciseType,
      blockType: params.blockType,
      linkedCourseId: params.linkedCourseId || null,
      subject: params.subject,
      level: currentFolderLevel || params.level || "6eme",
      difficulty: params.difficulty,
      questionCount: params.questionCount,
      subjectArea: params.subjectArea,
      instructions: params.instructions,
      folder_id: currentFolderId || null,
    }).then((id) => {
      if (!id) setAiError("Impossible de démarrer la génération. Réessaie.");
    });
  };

  const handlePhotoGenerate = (params: ExerciseFromPhotoParams) => {
    setIsPhotoModalOpen(false);
    startGeneration("exercise", {
      exerciseType: params.exerciseType,
      blockType: params.blockType,
      linkedCourseId: null,
      subject: params.subject,
      level: currentFolderLevel || params.level || "6eme",
      difficulty: params.difficulty,
      questionCount: params.questionCount,
      subjectArea: params.subjectArea,
      instructions: params.instructions,
      folder_id: currentFolderId || null,
      sourceExercise: params.sourceExercise,
      sourceQuestionCount: params.sourceQuestionCount,
      sourceFigureDescription: params.sourceFigureDescription,
      copyMode: params.copyMode,
      sourceFigures: params.sourceFigures,
    }).then((id) => {
      if (!id) setAiError("Impossible de démarrer la génération. Réessaie.");
    });
  };

  // Une ancienne version a été remise depuis l'historique : ce que l'éditeur affichait n'est plus le contenu enregistré.
  const handleVersionRestored = () => {
    setIsModalOpen(false);
    reload();
    resetForm();
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (hasNameConflict(formData.title, { folders, items: exercises, ignoreItemId: editingExercise?.id })) {
      alert(nameConflictMessage(EXERCISES_KIND));
      return;
    }


    setIsSubmitting(true);

    try {
      const url = "/api/admin/exercises";
      const method = editingExercise ? "PUT" : "POST";
      const { category = null, ...fields } = formData;
      const body = {
        ...fields,
        ...(editingExercise && category === originalCategory ? {} : { category }),
        id: editingExercise?.id,
        // Handle numeric conversions
        time_limit: formData.time_limit
          ? parseInt(String(formData.time_limit))
          : null,
        time_limit_minutes: formData.time_limit_minutes
          ? parseInt(String(formData.time_limit_minutes))
          : null,
        min_score_percent: formData.min_score_percent
          ? parseInt(String(formData.min_score_percent))
          : null,
        max_attempts: formData.max_attempts
          ? parseInt(String(formData.max_attempts))
          : null,
        // Handle empty strings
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
      resetForm();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Erreur inconnue";
      alert(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setOriginalCategory(null);
    setFormData({
      category: null,
      title: "",
      description: "",
      course_id: "",
      folder_id: currentFolderId || "",
      difficulty_level: "medium",
      type: "standard",
      level: currentFolderLevel || "6eme",
      grading_type: "auto",
      status: "draft",
      thumbnail_url: "",
      time_limit: 0,
      time_limit_minutes: 0,
      min_score_percent: 0,
      max_attempts: 0,
      content_json: [],
    });
    setEditingExercise(null);
  };

  const handleDelete = (id: string) =>
    trashItem(id, "Cet exercice ira dans la corbeille : tu pourras le restaurer pendant 30 jours.");


  const openEditModal = async (exercise: Exercise) => {
    fetchInitialData();
    const category = await readCategory(exercise);
    setOriginalCategory(category);
    setEditingExercise(exercise);
    setFormData({
      category,
      title: exercise.title,
      description: exercise.question || "",
      course_id: exercise.course_id || "",
      folder_id: exercise.folder_id || "",
      difficulty_level: exercise.difficulty_level || "medium",
      type: exercise.type || "standard",
      level: exercise.level || "6eme",
      grading_type: exercise.grading_type || "auto",
      status: exercise.status,
      thumbnail_url: exercise.thumbnail_url || "",
      time_limit: exercise.time_limit || 0,
      time_limit_minutes: exercise.time_limit_minutes || 0,
      estimated_time: exercise.estimated_time ?? 15,
      min_score_percent: exercise.min_score_percent || 0,
      max_attempts: exercise.max_attempts || 0,
      content_json: exercise.content_json || [],
    });
    setIsModalOpen(true);
  };

  const getDifficultyBadge = (level: string | null) => {
    if (!level) return null;
    return <DifficultyBadge level={level} />;
  };

  const filteredExercises = exercises.filter(
    (ex) =>
      (ex.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (ex.question &&
          ex.question.toLowerCase().includes(searchQuery.toLowerCase()))) &&
      (cycleFilter === "all" || getLevelCycle(ex.level) === cycleFilter)
  ).sort(compareDisplayOrder);

  // Ordre des exercices et des dossiers réglé avec les flèches : seulement sans recherche ni filtre.
  const canReorder = !searchQuery && cycleFilter === "all" && statusFilter === "all" && courseFilter === "all" && difficultyFilter === "all";
  const canReorderFolders = !searchQuery && cycleFilter === "all";

  // Les dossiers racine portent le niveau scolaire (`grade_level`) : c'est là
  // que filtrer par cycle a du sens. Une fois entré dans un dossier de niveau,
  // le cycle est déjà déterminé, on ne filtre plus les sous-dossiers de cours.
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
        icon={GraduationCap}
        title="Gestion des exercices"
        subtitle="Gérez les exercices et leur contenu"
        actions={
          <>
            <NewFolderButton onClick={openNewFolderModal} />
            <AiGenerateButton onClick={() => setIsAiModalOpen(true)} />
            <GlassButton size="sm" variant="navy" onClick={() => setIsBatchOpen(true)}>
              <Layers size={18} />
              Générer par lots
            </GlassButton>
            <GlassButton size="sm" variant="navy" onClick={() => setIsPhotoModalOpen(true)}>
              <Camera size={18} />
              Depuis une photo
            </GlassButton>
            <ImportJsonButton onClick={() => setShowImportModal(true)} />
            <TrashButton area="exercises" onRestored={() => reload(true)} />
            <GlassButton size="sm" variant="navy" onClick={() => { fetchInitialData(); resetForm(); setIsModalOpen(true); }}>
              <Plus size={18} />
              Nouvel exercice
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
        searchPlaceholder="Rechercher un exercice..."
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


      {/* Exercises Grid */}
      <ExerciseGrid loading={loading} filteredFolders={filteredFolders} handleFolderDragStart={handleFolderDragStart} handleDragOver={handleDragOver} handleDragLeave={handleDragLeave} handleDrop={handleDrop} setCurrentFolderId={setCurrentFolderId} setSearchQuery={setSearchQuery} dragOverFolderId={dragOverFolderId} canReorderFolders={canReorderFolders} folders={folders} moveFolder={moveFolder} setEditingFolder={setEditingFolder} setFolderFormData={setFolderFormData} setIsFolderModalOpen={setIsFolderModalOpen} handleDeleteFolder={handleDeleteFolder} currentFolderId={currentFolderId} subfolderCounts={subfolderCounts} filteredExercises={filteredExercises} handleDragStart={handleDragStart} setDraggedExerciseId={setDraggedExerciseId} getStatusBadge={getStatusBadge} canReorder={canReorder} moveItem={moveItem} getDifficultyBadge={getDifficultyBadge} getFullExercise={getFullExercise} handlePreview={handlePreview} openEditModal={openEditModal} duplicateExercise={duplicateExercise} handleDelete={handleDelete} />

      {/* Folder Creation/Edit Modal */}
      {isFolderModalOpen && <ExerciseFolderModal editingFolder={editingFolder} setIsFolderModalOpen={setIsFolderModalOpen} setEditingFolder={setEditingFolder} setFolderFormData={setFolderFormData} handleSaveFolder={handleSaveFolder} folderFormData={folderFormData} />}

      {/* Inline AI error */}
      {aiError && <ContentAiError message={aiError} onClose={() => setAiError(null)} />}


      {/* Modal AI Generator */}
      {isBatchOpen && (
        <ExerciseBatchModal
          onClose={() => { setIsBatchOpen(false); reload(true); }}
          defaultLevel={currentFolderLevel || "3eme"}
        />
      )}
      {isAiModalOpen && (
        <ExerciseGeneratorModal
          onGenerate={handleAiGenerate}
          onClose={() => setIsAiModalOpen(false)}
          defaultLevel={currentFolderLevel || undefined}
        />
      )}

      {isPhotoModalOpen && (
        <ExerciseFromPhotoModal
          onGenerate={handlePhotoGenerate}
          onGenerateBatch={generateAndWait}
          onClose={() => setIsPhotoModalOpen(false)}
          defaultLevel={currentFolderLevel || undefined}
        />
      )}

      {/* Modal Création/Édition - Full Screen */}
      {isModalOpen && <ExamSubjectContext.Provider value={examSubject}><ExerciseEditorModal editingExercise={editingExercise} setIsModalOpen={setIsModalOpen} handleSubmit={handleSubmit} formData={formData} setFormData={setFormData} courses={courses} folders={folders} uploading={uploading} handleFileUpload={handleFileUpload} currentFolderLevel={currentFolderLevel} isSubmitting={isSubmitting} onVersionRestored={handleVersionRestored} /></ExamSubjectContext.Provider>}

      {/* Preview Modal removed in favor of tab-based preview */}

      {showImportModal && (
        <ImportJsonModal
          label="exercice"
          onClose={() => setShowImportModal(false)}
          onFileLoaded={processImportFile}
          template={EXERCISE_JSON_TEMPLATE}
          templateFilename="modele_exercice.json"
        />
      )}
    </div>
  );
}


