/** Ce qui se travaille de tête dans chaque classe, petit à petit (d'après les programmes du site et de docs/generation). */
import { kindOf, type KindId, type Skill } from "./kinds";

type Row = [KindId, number, number];

const DEFAULTS: Record<string, Row[]> = {
  cp: [["add", 1, 5], ["complement", 0, 5], ["add", 1, 10], ["complement", 0, 10], ["sub", 0, 10], ["double", 1, 10], ["half", 2, 20], ["add", 1, 20], ["sequence", 2, 2]],
  ce1: [["add", 5, 50], ["sub", 1, 50], ["complement", 0, 100], ["double", 5, 50], ["half", 2, 100], ["addNear", 10, 90], ["tables", 2, 5], ["tables", 10, 10], ["sequence", 2, 5]],
  ce2: [["add", 20, 500], ["sub", 20, 500], ["complement", 0, 1000], ["tables", 2, 9], ["tens", 2, 100], ["division", 2, 9], ["timesOne", 11, 49], ["times25", 2, 20], ["sequence", 2, 9]],
  cm1: [["tables", 2, 10], ["division", 2, 10], ["tens", 2, 1000], ["timesOne", 11, 99], ["fractionOf", 2, 12], ["decimals", 1, 20], ["hole", 10, 200], ["sequence", 3, 12]],
  cm2: [["tables", 6, 12], ["decimals", 1, 100], ["decimalTimes", 1, 20], ["decimalTens", 1, 100], ["priorities", 2, 10], ["fractionOf", 2, 20], ["percent", 20, 200], ["sequence", 4, 15]],
  "6eme": [["decimals", 1, 200], ["decimalTimes", 1, 50], ["decimalTens", 1, 500], ["division", 2, 12], ["fractionOf", 2, 25], ["percent", 20, 400], ["priorities", 2, 20], ["hole", 10, 500], ["sequence", 5, 20]],
  "5eme": [["tables", 2, 12], ["priorities", 2, 25], ["relativeAdd", 2, 20], ["substitute", 2, 10], ["fractionOf", 2, 30], ["percent", 20, 600], ["sequence", 6, 25]],
  "4eme": [["relativeAdd", 2, 50], ["relativeMul", 2, 12], ["squares", 2, 12], ["roots", 2, 12], ["powers", 2, 6], ["powerRules", 1, 3], ["develop", 2, 9], ["equationSimple", 2, 20], ["equation", 2, 10]],
  "3eme": [["squares", 2, 15], ["gcd", 2, 12], ["developDouble", 1, 4], ["identityExpand", 1, 5], ["identityFactor", 1, 5], ["factorCommon", 2, 9], ["equationBoth", 2, 10]],
  "2nde": [["powerRules", 1, 4], ["roots", 2, 20], ["developDouble", 1, 5], ["identityExpand", 1, 9], ["identityFactor", 1, 9], ["factorTrinomial", 2, 9], ["equationBoth", 2, 15]],
  "1ere-generale": [["percent", 20, 2000], ["evolution", 20, 1000], ["equation", 2, 20], ["develop", 2, 12], ["powers", 2, 8], ["arithmetic", 3, 20], ["geometric", 2, 5]],
  "1ere-generale-maths": [["factorTrinomial", 2, 12], ["discriminant", 2, 9], ["arithmetic", 3, 30], ["geometric", 2, 6], ["derivative", 2, 9]],
  "terminale-generale-maths": [["derivative", 2, 12], ["primitive", 2, 9], ["binomial", 4, 10]],
  // Pas de programme de ces deux options dans le site : rien d'inventé, l'admin peut ajouter.
  "terminale-generale-expertes": [],
  "terminale-generale-complementaires": [],
};

/** La classe d'avant, pour revoir les acquis. */
export const PREVIOUS: Record<string, string> = {
  ce1: "cp", ce2: "ce1", cm1: "ce2", cm2: "cm1", "6eme": "cm2", "5eme": "6eme", "4eme": "5eme", "3eme": "4eme", "2nde": "3eme",
  "1ere-generale": "2nde", "1ere-generale-maths": "2nde", "terminale-generale-maths": "1ere-generale-maths",
  "terminale-generale-expertes": "terminale-generale-maths", "terminale-generale-complementaires": "1ere-generale-maths",
};

export const SHORT_LEVELS: Record<string, string> = {
  cp: "CP", ce1: "CE1", ce2: "CE2", cm1: "CM1", cm2: "CM2", "6eme": "6e", "5eme": "5e", "4eme": "4e", "3eme": "3e", "2nde": "2nde",
  "1ere-generale": "1re", "1ere-generale-maths": "1re spé", "terminale-generale-maths": "Tle spé",
  "terminale-generale-expertes": "Tle expertes", "terminale-generale-complementaires": "Tle compl.",
};

export const defaultSkills = (level: string): Skill[] =>
  (DEFAULTS[level] ?? []).map(([kind, min, max], i) => ({ id: `${kind}-${i + 1}`, kind, min, max, enabled: true }));

/** Une compétence ajoutée dans l'admin reprend les bornes de sa première apparition dans le programme. */
export function newSkill(kind: KindId, id: string): Skill {
  const row = Object.values(DEFAULTS).flat().find((r) => r[0] === kind);
  const [min, max] = row ? [row[1], row[2]] : kindOf(kind).range;
  return { id, kind, min, max, enabled: true };
}
