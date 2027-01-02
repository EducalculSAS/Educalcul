import type { Poly } from "./polynomial";

export type Difficulty = 1 | 2 | 3;
export const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 1, label: "Facile" },
  { id: 2, label: "Moyen" },
  { id: 3, label: "Difficile" },
];

export type Question = {
  /** Consigne courte (« Calcule », « Développe »…). */
  ask: string;
  prompt: string;
  /** Réponse attendue, telle qu'on l'affiche. */
  solution: string;
  /** Explication montrée après une erreur. */
  explanation: string;
} & ({ kind: "number"; value: number } | { kind: "expand" | "factor"; value: Poly });

export type Rand = () => number;
export const between = (rand: Rand, min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
export const pick = <T>(rand: Rand, list: readonly T[]) => list[between(rand, 0, list.length - 1)];
/** Écriture d'un entier avec le vrai signe moins ; entre parenthèses s'il est négatif dans un produit. */
export const num = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
export const wrap = (n: number) => (n < 0 ? `(${num(n)})` : `${n}`);

