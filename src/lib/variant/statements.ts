/**
 * Énoncés dont on sait recalculer la réponse. Liste fermée de phrases entières : une phrase qui dit autre chose
 * (« arrondis », « le chiffre de… ») n'est pas reconnue, donc jamais transformée.
 */
import { parseExpr, type Expr } from "./expr";
import { literalsOf, rewrite } from "./literals";
import { answerOf, displayed, fromChain, fromEquation, fromExpr, fromSubstitution, latex, type Computation } from "./computation";
import { numbered, paragraph, plain, type Skeleton } from "./text";

const M = "⟦\\d+⟧";
const UNIT = "(?: ?(?:mm|cm|dm|km|m|g|kg|cL|mL|L|€|euros))?";
const AFTER = "(?:,? (?:en|arrondi en) (?:euros|cm|m|km|écriture décimale))?(?:\\.| \\?)?(?: (?:donne|écris)(?: (?:le résultat|la réponse|la solution))?(?: sous (?:la )?forme (?:de |d'une |d'un )?| en )?(?:un |une )?(?:nombre )?(?:décimal|entier|fraction(?: irréductible)?|écriture décimale)\\.?)?";

const INSTRUCTION = new RegExp(
  `^(?:(?:calcule|calculer|calculez|effectue|effectuer)(?: ?:| mentalement ?:?| de tête ?:?)?|que vaut|combien vaut|combien font|combien fait|à quoi est égale?|quel est le résultat (?:de|du calcul)|quelle est l'écriture décimale de|quelle écriture est égale à|complète|écris|quelle est la valeur (?:de|du calcul)|donne le résultat de|place le résultat de) ?:? ?⟦0⟧(?: ?= ?\\?| sur la droite(?: graduée)?| avec une virgule| en (?:écriture décimale|nombre décimal))?${AFTER}$`,
  "i",
);
const ASKED = /^(?:⟦0⟧ ?= ?\?|pose ⟦0⟧\. (?:combien (?:vaut|fait)) ⟦1⟧ ?\?)$/i;
const EQUATION = new RegExp(`^(?:(?:résous|résoudre|résolvez) ?(?:l'équation)?(?: suivante)? ?:?|quelle est la solution (?:de )?(?:l'équation )?) ?⟦0⟧(?:\\.| \\?)?(?: quelle est la solution \\?| donne la solution\\.?)?$`, "i");
const AT = [
  new RegExp(`^(?:calcule|que vaut) ⟦0⟧ (?:pour|quand|lorsque|si) ⟦1⟧ ?[.?]?$`, "i"),
  new RegExp(`^(?:pour|si|quand|lorsque) ⟦1⟧ ?, (?:calcule|que vaut|combien vaut) ⟦0⟧ ?[.?]?$`, "i"),
];
const FUNCTION = new RegExp(`^(?:soit|on donne|on considère|on admet que)? ?(?: la fonction(?: \\$?f\\$?)?(?: définie)? par)? ?⟦0⟧ ?\\. (?:calcule|que vaut|combien vaut|quelle est la valeur de) ⟦1⟧ ?[.?]?$`, "i");

const CONVERSIONS: [string, string, number][] = [
  ["mètres", "km", 1000], ["centimètres", "m", 100], ["millimètres", "cm", 10], ["millimètres", "m", 1000], ["grammes", "kg", 1000],
  ["minutes", "(?:h|heures)", 60], ["secondes", "(?:min|minutes)", 60], ["centilitres", "L", 100], ["millilitres", "L", 1000], ["centimes", "(?:€|euros)", 100],
];
/** Phrases à nombres : « {0} » est le premier nombre de l'énoncé. */
const PHRASES: [string, string][] = [
  ["(?:quel est|que vaut|calcule) le double de # ?", "2 \\times {0}"],
  ["(?:quel est|que vaut|calcule) le triple de # ?", "3 \\times {0}"],
  ["(?:quelle est|que vaut|calcule) la moitié de # ?", "{0} \\div 2"],
  ["(?:quel est|que vaut|calcule) le quart de # ?", "{0} \\div 4"],
  ["(?:quel est|que vaut|calcule) le tiers de # ?", "{0} \\div 3"],
  ["(?:quelle est|que vaut|calcule) la somme de # et (?:de )?# ?", "{0} + {1}"],
  ["(?:quelle est|que vaut|calcule) la différence entre # et # ?", "{0} - {1}"],
  ["(?:quel est|que vaut|calcule) le produit de # (?:et|par) (?:de )?# ?", "{0} \\times {1}"],
  ["(?:quel est|que vaut|calcule) le quotient de # par # ?", "{0} \\div {1}"],
  ["quel (?:est le )?nombre (?:qui )?vient juste après # ?", "{0} + 1"],
  ["quel (?:est le )?nombre (?:qui )?vient juste avant # ?", "{0} - 1"],
  ["quel est le complément de # à # ?", "{1} - {0}"],
  ["combien faut-il ajouter à # pour (?:arriver à|obtenir|faire) # ?", "{1} - {0}"],
  [`un carré a (?:un )?côtés? de #${UNIT}\\. (?:quel est|calcule) son périmètre(?:,? en${UNIT})? ?`, "4 \\times {0}"],
  [`(?:quel est|calcule) le périmètre d'un carré de (?:côté )?#${UNIT}(?: de côté)?(?:,? en${UNIT})? ?`, "4 \\times {0}"],
  [`(?:quelle est|calcule) l'aire d'un carré de (?:côté )?#${UNIT}(?: de côté)?(?:,? en \\S+)? ?`, "{0} \\times {0}"],
  [`(?:quel est|calcule) le périmètre d'un rectangle de (?:longueur )?#${UNIT}(?: de long)? (?:et de (?:largeur )?|sur )#${UNIT}(?: de large)?(?:,? en${UNIT})? ?`, "2 \\times ({0} + {1})"],
  [`(?:quelle est|calcule) l'aire d'un rectangle de (?:longueur )?#${UNIT}(?: de long)? (?:et de (?:largeur )?|sur )#${UNIT}(?: de large)?(?:,? en \\S+)? ?`, "{0} \\times {1}"],
  [`(?:quel est|calcule) le volume d'un cube (?:d'arête|de côté) #${UNIT}(?:,? en \\S+)? ?`, "{0} \\times {0} \\times {0}"],
  ["combien (?:y a-t-il )?de mètres (?:y a-t-il )?dans # km ?", "{0} \\times 1000"],
  ["combien (?:y a-t-il )?de centimètres (?:y a-t-il )?dans # m ?", "{0} \\times 100"],
  ["combien (?:y a-t-il )?de grammes (?:y a-t-il )?dans # kg ?", "{0} \\times 1000"],
  ["combien (?:y a-t-il )?de minutes (?:y a-t-il )?dans # (?:h|heures) ?", "{0} \\times 60"],
  ["(?:combien vaut|que vaut|calcule) # (?:%|\\\\%) de #(?: ?€| euros)? ?", "{0} \\div 100 \\times {1}"],
  ["(?:combien (?:vaut|valent|font)|que vaut|calcule) (?:les |le |la )?# (?:de|des) #(?: ?€| euros)? ?", "{0} \\times {1}"],
  ["quel pourcentage de # représente # ?", "{1} \\div {0} \\times 100"],
  ["quel est l'opposé de # ?", "- {0}"],
  ["quel est l'inverse de # ?", "1 \\div {0}"],
  [`un cercle a un rayon de #${UNIT}\\. (?:quel est|combien mesure) son diamètre(?:,? en${UNIT})? ?`, "2 \\times {0}"],
  [`un cercle a un diamètre de #${UNIT}\\. (?:quel est|combien mesure) son rayon(?:,? en${UNIT})? ?`, "{0} \\div 2"],
  ["combien de dizaines (?:y a-t-il )?dans # ?", "{0} \\div 10"],
  ["combien de centaines (?:y a-t-il )?dans # ?", "{0} \\div 100"],
  ...CONVERSIONS.map(([into, from, factor]): [string, string] => [`combien (?:y a-t-il )?de ${into} (?:y a-t-il )?dans # ${from} ?`, `{0} \\times ${factor}`]),
];

const PHRASE_PATTERNS = PHRASES.map(([source, formula]) => ({ pattern: new RegExp(`^${source.replace(/#/g, `(${M})`)}[.?]?$`, "i"), formula }));
const MEAN = new RegExp(`^(?:quelle est|calcule) la moyenne (?:de |des )?(?:la série|cette série|notes|nombres)? ?(?:suivante)? ?:? ?(${M}(?: ?(?:;|,|et) ?${M})+) ?[.?]?$`, "i");

/** Un nombre seul (éventuellement entre dollars ou avec une unité) pour les phrases à nombres. */
const single = (math: string) => literalsOf(math).length === 1 && /^[\d\s\\,{}.;%~]+$/.test(math);

function phrase(sk: Skeleton): Computation | null {
  if (!sk.maths.every((m) => single(m) || /^\\[dt]?frac\{\d+\}\{\d+\}$/.test(m))) return null;
  const numbers = sk.maths.flatMap((m) => literalsOf(m));
  const build = (formula: string) => {
    const expr = parseExpr(formula.replace(/\{(\d)\}/g, (_, i) => sk.maths[Number(i)].replace(/\\%/g, "")));
    return expr ? fromExpr(expr, numbers) : null;
  };
  for (const { pattern, formula } of PHRASE_PATTERNS) if (pattern.test(sk.text)) return build(formula);
  if (MEAN.test(sk.text) && numbers.length > 2) return build(`(${numbers.map((_, i) => sk.maths[i]).join(" + ")}) \\div ${numbers.length}`);
  return null;
}

/** Calcul écrit dans la formule, sans le « A = » devant ni le « = ? » derrière. */
const bare = (math: string) => math.replace(/^[A-Z]\s*=\s*/, "").replace(/\s*=\s*(?:\?|\\ldots|\\dots|…)?\s*$/, "");

function instruction(sk: Skeleton): Computation | null {
  if (!(ASKED.test(sk.text) ? sk.maths.every((m) => m === sk.maths[0]) : sk.maths.length === 1 && INSTRUCTION.test(sk.text))) return null;
  const expr: Expr | null = parseExpr(bare(sk.maths[0]));
  // « Pose 21 + 7. Combien fait 21 + 7 ? » : les deux écritures portent les mêmes nombres.
  return expr && expr.node.k !== "num" ? fromExpr(expr, sk.maths.length === 1 ? expr.literals : sk.maths.flatMap((m) => literalsOf(m))) : null;
}

function substitution(sk: Skeleton): Computation | null {
  if (sk.maths.length !== 2) return null;
  const [first, second] = sk.maths;
  if (AT.some((p) => p.test(sk.text))) {
    const at = /^([a-z])\s*=\s*(.+)$/.exec(second);
    if (!at) return null;
    const body = bare(first);
    return fromSubstitution(body, at[1], at[2], body.replace(new RegExp(`(?<![a-z\\\\])${at[1]}(?![a-z])`, "g"), `(${at[2]})`));
  }
  if (FUNCTION.test(sk.text)) {
    const def = /^([a-z])\(([a-z])\)\s*=\s*(.+)$/.exec(first);
    const call = /^([a-z])\(\s*(-?[\d{},]+)\s*\)$/.exec(second);
    if (def && call && def[1] === call[1]) return fromSubstitution(def[3], def[2], call[2], second);
    // Suite « u_n = … » : calculer un terme.
    const term = /^([a-z])_\{?n\}?\s*=\s*(.+)$/.exec(first);
    const rank = /^([a-z])_\{?(\d+)\}?$/.exec(second);
    return term && rank && term[1] === rank[1] ? fromSubstitution(term[2], "n", rank[2], second) : null;
  }
  return null;
}

/** « Complète : 7 + [?] = 12 » : le trou est l'inconnue d'une équation. */
function hole(sk: Skeleton): Computation | null {
  if (!sk.text.includes("[?]")) return null;
  const whole = sk.text.replace(/^(?:complète|calcule|trouve le nombre manquant) ?:? ?/i, "").replace(/\.$/, "");
  const before = new RegExp(`^(${M}) ?=? ?\\[\\?\\]$`).exec(whole);
  if (before && sk.maths.length === 1) {
    const expr = parseExpr(bare(sk.maths[0]));
    return expr && expr.node.k !== "num" ? fromExpr(expr) : null;
  }
  const source = whole.replace("[?]", " h ").replace(/⟦(\d+)⟧/g, (_, i) => ` ${sk.maths[Number(i)].replace(/=\s*$/, " =")} `);
  const found = /^[^a-gi-z⟦]*(?:\\(?:times|div|cdot)[^a-gi-z⟦]*)*h/.test(source.replace(/\\(?:times|div|cdot|,)/g, "*")) ? fromEquation(source, "h") : null;
  // L'explication montre l'égalité complétée plutôt qu'une inconnue.
  return found && { ...found, explain: (map) => paragraph(displayed(rewrite(source, map)).replace("h", latex(answerOf(found, map))).trim()) };
}

/** Mots qui rendent un problème rédigé trop risqué : nombres cachés ou imposés (un cube, les billets), géométrie, temps. */
const RISKY = /\b(?:deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|vingt|trente|cent|mille|double|triple|moitié|quart|tiers|demi|chiffres?|arrondi\w*|environ|reste\w*|triangle|angle|degrés|arêtes?|faces?|sommets?|côtés|alphabet|lettres|(?:billets?|pièces?) de|jeu de|minimum|maximum|impair|pair|premier|multiple|diviseur)\b|au (?:moins|plus)|°|\d ?h ?\d|\b(?:minutes?|secondes?|heures?|jours?|semaines?|mois|vitesse)\b|km\/h/i;

export function recognizeStatement(html: string, explanation: unknown): Computation | null {
  const sk = numbered(html);
  if (!sk || !sk.maths.length) return null;
  if (sk.text.includes("[?]")) return hole(sk);
  const found = instruction(sk) ?? (sk.maths.length === 1 && EQUATION.test(sk.text) ? fromEquation(sk.maths[0], /[a-z](?![a-z])/.exec(sk.maths[0].replace(/\\[a-z]+/g, ""))?.[0] ?? "x") : null)
    ?? substitution(sk) ?? phrase(sk);
  if (found) return found;
  if (RISKY.test(plain(html)) || !sk.maths.every(single)) return null;
  return fromChain(sk.maths.map((m) => literalsOf(m)[0]), plain(explanation));
}
