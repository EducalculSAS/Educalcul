/**
 * Question « non notée » (réponse libre que rien n'a pu corriger : IA indisponible). Elle ne bloque pas la copie et ne
 * compte ni pour ni contre : le marqueur `revealed[clé].ungraded` la suit dans la progression enregistrée.
 * Côté serveur, elle est gardée dans graded_answers avec un barème de 0.
 */
export const UNGRADED_FEEDBACK = "La correction automatique est indisponible pour cette réponse : la question n'est pas notée.";

type Revealed = Record<string | number, { ungraded?: boolean } | undefined>;

export function ungradedCount(revealed: Revealed): number {
  return Object.values(revealed).filter((r) => r?.ungraded).length;
}

/** Barème de la copie sans les questions non notées. */
export function gradedTotal(questions: { key: string | number; points: number }[], revealed: Revealed): number {
  return questions.reduce((total, q) => total + (revealed[q.key]?.ungraded ? 0 : q.points), 0);
}

/** Phrase ajoutée à l'écran de résultat. */
export function ungradedNote(count: number): string {
  if (!count) return "";
  return count > 1 ? `${count} questions n'ont pas pu être corrigées : elles ne comptent pas dans ta note.` : "1 question n'a pas pu être corrigée : elle ne compte pas dans ta note.";
}
