/**
 * La note d'un exercice ou d'un quiz est celle du premier essai noté : sa correction a été montrée, les essais
 * suivants sont de l'entraînement et ne la remplacent pas.
 */
export function isNoted(row: { score_percent?: number | null; attempts_history?: unknown } | null | undefined): boolean {
  if (row?.score_percent != null) return true;
  return Array.isArray(row?.attempts_history) && row.attempts_history.some((a) => typeof (a as { score_percent?: unknown })?.score_percent === "number");
}

/** Entrée d'historique : un entraînement ne porte ni note ni réussite, les moyennes et « meilleur score » l'ignorent. */
export function attemptEntry<T extends { score_percent: number | null; passed: boolean | null; pending?: boolean }>(noted: boolean, attempt: T) {
  return noted ? { ...attempt, score_percent: undefined, passed: undefined, pending: undefined, training: true, training_percent: attempt.score_percent } : attempt;
}
