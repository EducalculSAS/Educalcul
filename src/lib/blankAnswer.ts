/** Comparaison d'une réponse saisie à la réponse attendue (textes à trous, correction sans IA). */

// La virgule n'est décimale que si TOUTE la réponse est un nombre : « (1,2) » ou « 1, 2 » restent tels quels.
const comparable = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/^(-?\d+),(\d+)$/, "$1.$2");

export function sameAnswer(expected: unknown, given: unknown): boolean {
  return comparable(expected) === comparable(given);
}

/** Un trou peut accepter plusieurs réponses, séparées par « | ». */
export function blankMatches(expected: unknown, given: unknown): boolean {
  return String(expected).split("|").some((alternative) => sameAnswer(alternative, given));
}
