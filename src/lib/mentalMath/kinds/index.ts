import type { Kind, Rand } from "../base";
import { CALCULS } from "./calculs";
import { NOMBRES } from "./nombres";
import { ALGEBRE } from "./algebre";
import { LYCEE } from "./lycee";

export const KINDS = { ...CALCULS, ...NOMBRES, ...ALGEBRE, ...LYCEE };
export type KindId = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as KindId[];
export const isKind = (v: unknown): v is KindId => typeof v === "string" && Object.prototype.hasOwnProperty.call(KINDS, v);

/** Une compétence d'une classe : son genre et ses bornes, réglables dans l'admin. */
export interface Skill {
  id: string;
  kind: KindId;
  min: number;
  max: number;
  enabled: boolean;
}

export const kindOf = (kind: KindId): Kind => KINDS[kind];
export const skillLabel = (s: Pick<Skill, "kind" | "min" | "max">) => kindOf(s.kind).label(s.min, s.max);

export type Difficulty = 1 | 2 | 3;
export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 1, label: "Facile" },
  { id: 2, label: "Moyen" },
  { id: 3, label: "Difficile" },
];

/** Facile et moyen restent dans le bas des bornes de la classe ; difficile les utilise en entier. */
export function makeQuestion(skill: Pick<Skill, "kind" | "min" | "max">, difficulty: Difficulty, rand: Rand = Math.random) {
  const { make, fixed } = kindOf(skill.kind);
  const max = fixed || difficulty === 3 ? skill.max : skill.min + Math.ceil(((skill.max - skill.min) * difficulty) / 3);
  return make(skill.min, max, rand);
}
