import type { PlanRules } from "@/lib/access/rules";
import { compareDisplayOrder } from "@/lib/contentOrder";
import { compareCourseOrder } from "@/lib/courseOrder";
import { isDifficultyAllowed } from "@/lib/difficultyAccess";

/**
 * Calcul pur de ce qui est ouvert. Appliqué par le serveur (access/content) et repris tel quel par l'aperçu de
 * l'admin : les deux ne peuvent pas diverger.
 */

export interface CourseRef { id: string | number; folder_id: number | null; chapter_order?: number | null; title?: string | null }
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
