/** Ligne de tentative d'un exercice ou d'un quiz, telle que la lit la page « Correction ». */
interface AttemptRow {
  progress_json?: unknown;
  status?: string | null;
  attempts_history?: unknown;
}

/**
 * Ce que montre la correction : la copie en cours d'enregistrement, sauf si un nouvel essai commencé (non fini) l'a
 * écrasée ; on reprend alors le détail du dernier essai terminé, gardé dans l'historique.
 */
export function reviewProgress(row: AttemptRow | null | undefined): Record<string, unknown> | null {
  if (!row) return null;
  const current = (row.progress_json ?? null) as Record<string, unknown> | null;
  if (row.status === "completed" || !Array.isArray(row.attempts_history)) return current;
  const last = row.attempts_history.at(-1) as { score?: number; detail?: Record<string, unknown> } | undefined;
  return last?.detail ? { ...last.detail, score: last.score ?? 0 } : current;
}

/** Détail envoyé par le lecteur avec un essai terminé : un objet de taille raisonnable, sinon rien. */
export function attemptDetail(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return JSON.stringify(value).length < 200_000 ? (value as Record<string, unknown>) : null;
}
