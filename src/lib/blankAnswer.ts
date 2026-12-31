/** Comparaison d'une réponse saisie à la réponse attendue (textes à trous, correction sans IA). */

// Ce qu'un clavier de téléphone ou une réponse écrite en formule change sans rien changer au sens.
function tidy(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/^\$(.*)\$$/, "$1")
    .replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2")
    .replace(/\{,\}/g, ",")
    .replace(/[\u2019\u2018]/g, "'")
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/\s+/g, " ")
    // « 3 000 » = « 3000 » : seulement des groupes de trois chiffres.
    .replace(/(?<=\d) (?=\d{3}(?!\d))/g, "")
    .trim();
}

// La virgule n'est décimale que si TOUTE la réponse est un nombre : « (1,2) » ou « 1, 2 » restent tels quels.
const NUMBER = /^-?\d+([.,]\d+)?$/;
const comparable = (value: unknown) => {
  const text = tidy(value);
  return NUMBER.test(text) ? String(Number(text.replace(",", "."))) : text;
};

export function sameAnswer(expected: unknown, given: unknown): boolean {
  return comparable(expected) === comparable(given);
}

/** Un trou peut accepter plusieurs réponses, séparées par « | ». */
export function blankMatches(expected: unknown, given: unknown): boolean {
  return String(expected).split("|").some((alternative) => sameAnswer(alternative, given));
}
