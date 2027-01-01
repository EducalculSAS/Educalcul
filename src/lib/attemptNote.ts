/**
 * La note d'un exercice ou d'un quiz est celle du premier essai noté : sa correction a été montrée, les essais
 * suivants sont de l'entraînement et ne la remplacent pas. Pour rattraper un raté : voir lib/recovery.ts.
 */
export function isNoted(row: { score_percent?: number | null; attempts_history?: unknown } | null | undefined): boolean {
  if (row?.score_percent != null) return true;
  return Array.isArray(row?.attempts_history) && row.attempts_history.some((a) => typeof (a as { score_percent?: unknown })?.score_percent === "number");
}

/** Entrée d'historique : un entraînement ne porte ni note ni réussite, les moyennes et « meilleur score » l'ignorent. */
export function attemptEntry<T extends { score_percent: number | null; passed: boolean | null; pending?: boolean }>(noted: boolean, attempt: T) {
  return noted ? { ...attempt, score_percent: undefined, passed: undefined, pending: undefined, training: true, training_percent: attempt.score_percent } : attempt;
}

/** Un raté rattrapé le reste, même après d'autres entraînements. */
export const isRecovered = (history: { recovered?: boolean }[]) => history.some((a) => a.recovered);

/** Phrase de l'écran de fin : le dernier essai compte-t-il ? `recovered` : titre du raté qu'il vient de rattraper. */
export function attemptNotice(history: { score_percent?: number | null; pending?: boolean; training?: boolean; recovered?: boolean }[], recovered?: string | null): string | null {
  const last = history.at(-1);
  if (!last) return null;
  const lead = last.recovered ? "Tu as rattrapé ce raté : il compte comme réussi, ta note reste la même."
    : last.pending ? "Cet essai comptera quand ta copie sera corrigée."
    : last.training ? "Essai d'entraînement : ta note ne change pas."
    : last.score_percent != null ? "Cet essai compte pour ta note."
    : "Cet essai n'a pas pu être noté.";
  return recovered ? `${lead} Bravo, tu as rattrapé « ${recovered} ».` : lead;
}
