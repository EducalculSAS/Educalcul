"use client";

import { compareDisplayOrder } from "@/lib/contentOrder";
import { useState } from "react";
import { useSubscription } from "@/lib/useSubscription";
import { isDifficultyAllowed } from "@/lib/difficultyAccess";
import { normalizeDifficulty } from "@/lib/difficultyLevels";
import ContentCard, { type ContentProgress } from "@/components/child/content/ContentCard";
import CourseFilteredList from "@/components/child/content/CourseFilteredList";
import ProgressiveList from "@/components/ui/ProgressiveList";
import FolderBrowser from "@/components/child/content/FolderBrowser";
import { useFolderNavigation, type CatalogFolder } from "@/components/child/content/useFolderNavigation";

interface ExerciseRow {
  id: string; folder_id: number | null; course_id?: string | number | null; title: string; description?: string; question?: string;
  difficulty_level?: string; thumbnail_url?: string; courses?: { title?: string };
}

/** Navigation par dossiers + grille d'exercices : tout le jeu de données
 * (dossiers, exercices publiés, progression) arrive déjà chargé depuis le
 * serveur — plus de 3 aller-retours API au montage. Reste un client island
 * car la navigation entre dossiers doit rester instantanée (pas de rechargement
 * réseau à chaque clic) et persiste le dossier courant dans un cookie de
 * session (voir useSessionFolderId.ts).
 */
export default function ExercisesCatalog({
  allFolders, allExercises, levelFolderId, rootFolderIds, initialProgress, filterCourseId,
}: {
  allFolders: CatalogFolder[];
  allExercises: ExerciseRow[];
  levelFolderId: number | null;
  /** Plusieurs niveaux visibles : un dossier racine par niveau (voir resolveLevelScope). */
  rootFolderIds?: number[] | null;
  initialProgress: ContentProgress;
  /** Quand présent, affiche uniquement les exercices de ce cours (venant du
   * bouton "Faire les exercices" en fin de cours) au lieu de la navigation
   * par dossiers. */
  filterCourseId?: string | number | null;
}) {
  const sub = useSubscription();
  const [exerciseProgress] = useState<ContentProgress>(initialProgress);
  const nav = useFolderNavigation({ allFolders, levelFolderId, rootFolderIds, storageKey: "child_exercises_folder" });

  const renderExerciseCard = (exercise: ExerciseRow, index: number, indexOffset: number) => (
    <ContentCard
      key={exercise.id}
      title={exercise.title}
      courseTitle={exercise.courses?.title}
      description={exercise.description || exercise.question || "Entraîne-toi sur ce sujet."}
      thumbnailSrc={exercise.thumbnail_url}
      thumbnailBgClass="bg-[var(--greek-cream)]"
      difficultyLevel={exercise.difficulty_level}
      progress={exerciseProgress[exercise.id]}
      locked={!sub.loading && !isDifficultyAllowed(sub.features.access_level_exercises, normalizeDifficulty(exercise.difficulty_level))}
      href={`/child/exercises/${exercise.id}`}
      startLabel="Commencer"
      animationDelayMs={Math.min(indexOffset + index, 6) * 30}
    />
  );

  if (filterCourseId != null) {
    const courseExercises = allExercises.filter((ex) => String(ex.course_id ?? "") === String(filterCourseId)).sort(compareDisplayOrder);
    const courseTitle = courseExercises[0]?.courses?.title;
    return (
      <CourseFilteredList
        backHref="/child/exercises"
        backLabel="Tous les exercices"
        isEmpty={courseExercises.length === 0}
        emptyEmblem="calculator"
        emptyTitle="Pas encore d'exercices"
        emptyText="Ce cours n'a pas encore d'exercices associés."
        heading={<>Exercices {courseTitle ? ` : ${courseTitle}` : "de ce cours"}</>}
      >
        <ProgressiveList items={courseExercises}>{(exercise, index) => renderExerciseCard(exercise, index, 0)}</ProgressiveList>
      </CourseFilteredList>
    );
  }

  const currentExercises = allExercises.filter((ex) => (ex.folder_id ?? null) === nav.displayParentId).sort(compareDisplayOrder);

  return (
    <FolderBrowser
      nav={nav}
      allFolders={allFolders}
      rootFolderIds={rootFolderIds}
      hasItems={currentExercises.length > 0}
      emptyEmblem="calculator"
      emptyText="Il n'y a pas d'exercices ici pour le moment."
    >
      <ProgressiveList key={nav.displayParentId ?? "root"} items={currentExercises}>{(exercise, index) => renderExerciseCard(exercise, index, nav.currentFolders.length)}</ProgressiveList>
    </FolderBrowser>
  );
}
