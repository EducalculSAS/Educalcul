import "server-only";
import { cache } from "react";
import { getAccount } from "@/lib/access/account";
import type { PlanRules } from "@/lib/access/rules";
import { resolveLevelScope, type CatalogFolder } from "@/lib/childCatalog";
import { loadPublishedCatalog, loadPublishedFolders } from "@/lib/childCatalogLoaders";
import { compareDisplayOrder } from "@/lib/contentOrder";
import { compareCourseOrder } from "@/lib/courseOrder";
import { isDifficultyAllowed } from "@/lib/difficultyAccess";
import { visibleLevels } from "@/lib/specialties";
import { rowGuard } from "@/lib/validate";

/**
 * Cours, exercices et quiz ouverts à un compte. Tout est décidé ici, côté serveur : un contenu fermé n'est jamais
 * envoyé au navigateur. Dès qu'une limite s'applique, un exercice ou un quiz sans cours est fermé.
 */

interface CourseRef { id: string | number; folder_id: number | null; chapter_order?: number | null; title?: string | null }
export interface ItemRef { id: string | number; course_id?: string | number | null; difficulty_level?: string | null; display_order?: number | null; category?: string | null }

/** Les `max` premiers cours de chaque chapitre (dossier), dans l'ordre réglé par l'admin. */
export function openCourses(courses: CourseRef[], max: number): Set<string> | null {
  if (max < 0) return null;
  const chapters = new Map<number | null, CourseRef[]>();
  for (const c of courses) chapters.set(c.folder_id, [...(chapters.get(c.folder_id) ?? []), c]);
  return new Set([...chapters.values()].flatMap((list) => list.sort(compareCourseOrder).slice(0, max).map((c) => String(c.id))));
}

/** Les `max` premiers exercices (ou quiz) de chaque cours ouvert. `null` : aucune limite de nombre ni de cours. */
export function openItemIds(items: ItemRef[], courses: Set<string> | null, max: number, rules: PlanRules): Set<string> | null {
  if (!courses && max < 0) return null;
  const counts = new Map<string, number>();
  const open = new Set<string>();
  for (const item of [...items].sort(compareDisplayOrder)) {
    const course = item.course_id == null ? null : String(item.course_id);
    if (course === null || (courses && !courses.has(course)) || item.category === "examen") continue;
    if (!isDifficultyAllowed(rules.difficulty_max, item.difficulty_level)) continue;
    const n = counts.get(course) ?? 0;
    if (max >= 0 && n >= max) continue;
    counts.set(course, n + 1);
    open.add(String(item.id));
  }
  return open;
}

export function buildContentAccess(rules: PlanRules, courses: CourseRef[], exercises: ItemRef[], quizzes: ItemRef[]) {
  const openCourseIds = openCourses(courses, rules.courses_per_chapter);
  const openExerciseIds = openItemIds(exercises, openCourseIds, rules.exercises_per_course, rules);
  const openQuizIds = openItemIds(quizzes, openCourseIds, rules.quizzes_per_course, rules);
  const can = (item: ItemRef, open: Set<string> | null) => {
    if (!isDifficultyAllowed(rules.difficulty_max, item.difficulty_level)) return false;
    // Un sujet d'examen n'a pas de cours : seul l'interrupteur « examens » le règle.
    if (item.category === "examen") return rules.exams;
    return !open || open.has(String(item.id));
  };
  return {
    rules,
    openCourseIds,
    openExerciseIds,
    /** Rien à filtrer : évite des lectures aux formules complètes. */
    unrestricted: !openCourseIds && !openExerciseIds && !openQuizIds && rules.difficulty_max === "difficile" && rules.exams,
    canCourse: (id: string | number | null | undefined) => !openCourseIds || (id != null && openCourseIds.has(String(id))),
    canExercise: (item: ItemRef) => can(item, openExerciseIds),
    canQuiz: (item: ItemRef) => can(item, openQuizIds),
  };
}

export type ContentAccess = ReturnType<typeof buildContentAccess>;

const isFolder = rowGuard<CatalogFolder>({ id: "number", name: "string" });
const isRef = <T extends { id: string | number }>(v: unknown): v is T => rowGuard<{ id: string | number }>({ id: "id" })(v);

export const getContentAccess = cache(async (authId: string): Promise<ContentAccess> => {
  const account = await getAccount(authId);
  const { rules } = account;
  if (Math.max(rules.courses_per_chapter, rules.exercises_per_course, rules.quizzes_per_course) < 0) return buildContentAccess(rules, [], [], []);

  const folders = await loadPublishedFolders("course_folders", "id, parent_id, name, grade_level", isFolder);
  const { folderIds } = resolveLevelScope(folders, visibleLevels(account.gradeLevel, account.extraLevels));
  const [courses, exercises, quizzes] = await Promise.all([
    loadPublishedCatalog<CourseRef>("courses", "id, folder_id, chapter_order, title", { folderIds }, isRef),
    loadPublishedCatalog<ItemRef>("exercises", "id, course_id, display_order, difficulty_level, category", {}, isRef),
    loadPublishedCatalog<ItemRef>("quizzes", "id, course_id, display_order, difficulty_level", {}, isRef),
  ]);
  return buildContentAccess(rules, courses, exercises, quizzes);
});
