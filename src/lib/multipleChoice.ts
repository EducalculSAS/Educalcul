/** Choix multiples (plusieurs bonnes réponses) : mention, correction « tout ou rien » et réglages de l'éditeur. */

export const MULTIPLE_HINT = "Plusieurs réponses possibles";

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined || value === null || value === "" ? [] : [value]);

/** Juste seulement si l'élève a coché toutes les bonnes réponses et aucune autre. */
export function sameSelection(correctAnswer: unknown, answer: unknown): boolean {
  const correct = asList(correctAnswer).map(String);
  const selected = asList(answer).map(String);
  return correct.length > 0 && correct.length === selected.length && correct.every((a) => selected.includes(a));
}

/** Réponse attendue quand l'admin change le type d'une question : on la garde entre choix unique et multiple. */
export function answerForType(from: string, to: string, correct: string | string[] | undefined): string | string[] {
  const choice = (t: string) => t === "single_choice" || t === "multiple_choice";
  const kept = choice(from) && choice(to) ? (asList(correct) as string[]) : [];
  return to === "multiple_choice" ? kept : kept[0] ?? "";
}

/** Une option supprimée ne doit pas rester une bonne réponse (la question serait impossible à réussir). */
export function answerWithout(correct: string | string[] | undefined, option: string): string | string[] | undefined {
  if (Array.isArray(correct)) return correct.filter((a) => a !== option);
  return correct === option ? "" : correct;
}
