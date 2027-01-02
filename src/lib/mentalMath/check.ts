import { checkPoly, type PolyVerdict } from "./polynomial";
import type { Question } from "./base";

export type Verdict = PolyVerdict;

/** « unreadable » : rien n'est compté, l'élève corrige son écriture. */
export function checkAnswer(q: Question, input: string): Verdict {
  if (q.kind !== "number") return checkPoly(input, q.value, q.kind);
  const s = input.replace(/[\s\u202f]/g, "").replace(/[−–]/g, "-").replace(",", ".").replace(/^x=/i, "");
  if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return "unreadable";
  return Math.abs(Number(s) - q.value) < 1e-9 ? "right" : "wrong";
}
