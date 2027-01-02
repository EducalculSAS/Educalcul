import type { ThemeId } from "./themes";
import { checkPoly, type PolyVerdict } from "./polynomial";
import { numericQuestion } from "./generateNumeric";
import { algebraQuestion } from "./generateAlgebra";
import type { Difficulty, Question, Rand } from "./base";

export { DIFFICULTIES, type Difficulty, type Question, type Rand } from "./base";

const NUMERIC = ["addition", "soustraction", "multiplication", "division", "puissances", "equations"] as const;
type NumericTheme = (typeof NUMERIC)[number];

export function makeQuestion(theme: ThemeId, difficulty: Difficulty, rand: Rand = Math.random): Question {
  return (NUMERIC as readonly string[]).includes(theme)
    ? numericQuestion(theme as NumericTheme, difficulty, rand)
    : algebraQuestion(theme as Exclude<ThemeId, NumericTheme>, difficulty, rand);
}

/** « unreadable » : rien n'est compté, l'élève corrige son écriture. */
export function checkAnswer(q: Question, input: string): PolyVerdict {
  if (q.kind !== "number") return checkPoly(input, q.value, q.kind);
  const s = input.replace(/[\s\u202f]/g, "").replace(/[−–]/g, "-").replace(/^x=/i, "");
  if (!/^[+-]?\d+$/.test(s)) return "unreadable";
  return Number(s) === q.value ? "right" : "wrong";
}
