/**
 * Rattrapage d'un raté : réussir du premier coup sa variante (mêmes questions, autres nombres, voir lib/variant),
 * ou à défaut un AUTRE contenu proche du même cours, le fait passer en « réussi ». Refaire le même reste de l'entraînement.
 */
import { difficultyRank, normalizeDifficulty } from "@/lib/difficultyLevels";

export interface RecoveryItem {
  id: string | number;
  title: string;
  course_id: string | number | null;
  difficulty_level: string | null;
  display_order?: number | null;
  category?: string | null;
  grading_type?: string | null;
}

/** Ce que l'écran propose après un raté ; `title` nul : plus de contenu similaire, `href` mène au cours. */
export interface RecoveryOffer {
  title: string | null;
  href: string;
  variant?: boolean;
}

const gap = (a: RecoveryItem, b: RecoveryItem) =>
  Math.abs(difficultyRank(normalizeDifficulty(a.difficulty_level)) - difficultyRank(normalizeDifficulty(b.difficulty_level)));

/** Même cours et un palier d'écart au plus. */
export const isSimilar = (a: RecoveryItem, b: RecoveryItem) =>
  String(a.id) !== String(b.id) && a.course_id != null && String(a.course_id) === String(b.course_id) && gap(a, b) <= 1;

/** Le contenu à proposer : jamais fait, corrigé automatiquement, le plus proche en difficulté. */
export function pickSimilar<T extends RecoveryItem>(failed: RecoveryItem, candidates: T[], done: Set<string>): T | null {
  return candidates
    .filter((c) => isSimilar(failed, c) && !done.has(String(c.id)) && c.category !== "examen" && c.grading_type !== "manual")
    .sort((a, b) => gap(failed, a) - gap(failed, b) || (a.display_order ?? 0) - (b.display_order ?? 0))[0] ?? null;
}

/** Le raté rattrapé par une réussite : celui d'où vient l'élève (`wanted`), sinon le plus récent. Un seul à la fois. */
export function pickRecovered<T extends RecoveryItem>(passed: RecoveryItem, failuresNewestFirst: T[], wanted?: string | null): T | null {
  if (passed.category === "examen") return null;
  const similar = failuresNewestFirst.filter((f) => isSimilar(f, passed));
  return similar.find((f) => String(f.id) === wanted) ?? similar[0] ?? null;
}
