import type { Poly } from "./polynomial";

export type Question = {
  /** Consigne courte (« Calcule », « Développe »…). */
  ask: string;
  prompt: string;
  /** Réponse attendue, telle qu'on l'affiche. */
  solution: string;
  /** Explication montrée après une erreur. */
  explanation: string;
} & ({ kind: "number"; value: number; decimal?: boolean } | { kind: "expand" | "factor"; value: Poly });

export type Rand = () => number;

/** Une compétence possible : son nom selon les bornes, les bornes permises dans l'admin et sa fabrique de questions. */
export interface Kind {
  label: (min: number, max: number) => string;
  /** Plus petite et plus grande borne réglables. */
  range: [number, number];
  /** La borne haute est une cible (« compléments à 100 ») : pas de niveau facile ou difficile. */
  fixed?: boolean;
  make: (min: number, max: number, rand: Rand) => Question;
}

export const between = (rand: Rand, min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
export const pick = <T>(rand: Rand, list: readonly T[]) => list[between(rand, 0, list.length - 1)];
/** Écriture d'un nombre : vrai signe moins, virgule, milliers séparés. */
export const num = (n: number) => `${n < 0 ? "−" : ""}${String(Math.abs(n)).replace(".", ",")}`;
export const wrap = (n: number) => (n < 0 ? `(${num(n)})` : num(n));

export const calc = (prompt: string, value: number, explanation: string, ask = "Calcule"): Question =>
  ({ ask, prompt, value, solution: num(value), explanation, kind: "number", decimal: !Number.isInteger(value) });
