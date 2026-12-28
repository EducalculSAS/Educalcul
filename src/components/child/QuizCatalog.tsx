"use client";

import { compareDisplayOrder } from "@/lib/contentOrder";
import { quizThumbnailSrc } from "@/lib/quizThumbnail";
import { useState } from "react";
import { useSubscription } from "@/lib/useSubscription";
import { isDifficultyAllowed } from "@/lib/difficultyAccess";
import { normalizeDifficulty } from "@/lib/difficultyLevels";
import ContentCard, { type ContentProgress } from "@/components/child/content/ContentCard";
import CourseFilteredList from "@/components/child/content/CourseFilteredList";
import ProgressiveList from "@/components/ui/ProgressiveList";
import FolderBrowser from "@/components/child/content/FolderBrowser";
import { useFolderNavigation, type CatalogFolder } from "@/components/child/content/useFolderNavigation";

interface QuizRow {
  id: string; folder_id: number | null; course_id?: string | number | null; title: string; description?: string;
  thumbnail_filename?: string; difficulty_level?: string; courses?: { title?: string };
}

/** Navigation par dossiers + grille de quiz : même recette que
 * ExercisesCatalog/CoursesCatalog (données prêtes côté serveur, navigation
 * de dossiers en client island pour rester instantanée). */
export default function QuizCatalog({
  allFolders, allQuizzes, levelFolderId, rootFolderIds, initialProgress, filterCourseId,
}: {
  allFolders: CatalogFolder[];
  allQuizzes: QuizRow[];
  levelFolderId: number | null;
  /** Plusieurs niveaux visibles : un dossier racine par niveau (voir resolveLevelScope). */
  rootFolderIds?: number[] | null;
  initialProgress: ContentProgress;
  /** Quand présent, affiche uniquement les quiz de ce cours (venant du
   * bouton "Tenter le quiz" en fin de cours) au lieu de la navigation par
   * dossiers. */
  filterCourseId?: string | number | null;
}) {
  const sub = useSubscription();
  const [quizProgress] = useState<ContentProgress>(initialProgress);
  const nav = useFolderNavigation({ allFolders, levelFolderId, rootFolderIds, storageKey: "child_quiz_folder" });

  const renderQuizCard = (quiz: QuizRow, index: number, indexOffset: number) => (
    <ContentCard
      key={quiz.id}
      title={quiz.title}
      courseTitle={quiz.courses?.title}
      description={quiz.description || "Relève ce défi pour prouver tes compétences."}
      thumbnailSrc={quizThumbnailSrc(quiz.thumbnail_filename)}
      thumbnailBgClass="bg-[var(--greek-blue)]/10"
      difficultyLevel={quiz.difficulty_level}
      progress={quizProgress[quiz.id]}
      locked={!sub.loading && !isDifficultyAllowed(sub.features.access_level_exercises, normalizeDifficulty(quiz.difficulty_level))}
      href={`/child/quiz/${quiz.id}`}
      startLabel="Lancer le quiz"
      animationDelayMs={Math.min(indexOffset + index, 6) * 30}
    />
  );

  if (filterCourseId != null) {
    const courseQuizzes = allQuizzes.filter((q) => String(q.course_id ?? "") === String(filterCourseId)).sort(compareDisplayOrder);
    const courseTitle = courseQuizzes[0]?.courses?.title;
    return (
      <CourseFilteredList
        backHref="/child/quiz"
        backLabel="Tous les quiz"
        isEmpty={courseQuizzes.length === 0}
        emptyEmblem="trophy"
        emptyTitle="Pas encore de quiz"
        emptyText="Ce cours n'a pas encore de quiz associé."
        heading={<>Quiz {courseTitle ? ` : ${courseTitle}` : "de ce cours"}</>}
      >
        <ProgressiveList items={courseQuizzes}>{(quiz, index) => renderQuizCard(quiz, index, 0)}</ProgressiveList>
      </CourseFilteredList>
    );
  }

  const currentQuizzes = allQuizzes.filter((q) => (q.folder_id ?? null) === nav.displayParentId).sort(compareDisplayOrder);

  return (
    <FolderBrowser
      nav={nav}
      allFolders={allFolders}
      rootFolderIds={rootFolderIds}
      hasItems={currentQuizzes.length > 0}
      emptyEmblem="trophy"
      emptyText="Reviens plus tard pour de nouveaux défis."
    >
      <ProgressiveList key={nav.displayParentId ?? "root"} items={currentQuizzes}>{(quiz, index) => renderQuizCard(quiz, index, nav.currentFolders.length)}</ProgressiveList>
    </FolderBrowser>
  );
}
