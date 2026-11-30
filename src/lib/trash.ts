/**
 * Corbeille des contenus (cours, exercices, quiz et leurs dossiers). Les lignes sont copiées dans `trash_items` par un
 * déclencheur de la base AVANT leur suppression (admin ou SQL) et gardées 30 jours ; une purge planifiée les efface ensuite.
 */

export type TrashArea = "courses" | "exercises" | "quizzes";

/** Types d'éléments rangés dans la corbeille de chaque rubrique : une corbeille par rubrique. */
export const TRASH_AREAS: Record<TrashArea, readonly string[]> = {
  courses: ["course", "course_folder"],
  exercises: ["exercise", "exercise_folder"],
  quizzes: ["quiz", "quiz_folder"],
};

export const TRASH_KIND_LABELS: Record<string, string> = {
  course: "Cours",
  course_folder: "Dossier",
  exercise: "Exercice",
  exercise_folder: "Dossier",
  quiz: "Quiz",
  quiz_folder: "Dossier",
};

export const TRASH_AREA_LABELS: Record<TrashArea, string> = {
  courses: "cours",
  exercises: "exercices",
  quizzes: "quiz",
};

export const TRASH_RETENTION_DAYS = 30;

export const isTrashArea = (v: unknown): v is TrashArea => typeof v === "string" && Object.prototype.hasOwnProperty.call(TRASH_AREAS, v);

export const isTrashFolderKind = (kind: string) => kind.endsWith("_folder");

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface TrashItem {
  id: string;
  kind: string;
  original_id: number;
  title: string | null;
  level: string | null;
  deleted_at: string;
  purge_at: string;
}

/** Jours restants avant la suppression définitive (0 = disparaît dans la journée). */
export function trashDaysLeft(purgeAt: string, now: number = Date.now()): number {
  const ms = new Date(purgeAt).getTime() - now;
  return Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 86_400_000)) : 0;
}
