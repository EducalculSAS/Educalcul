import { between, type Rand } from "./base";
import { drawQuestion } from "./draw";
import type { KindId } from "./kinds";

/** Les questions de l'accueil : une notion différente à chaque tour. */
const ROUNDS: { kind: KindId; min: number; max: number }[] = [
  { kind: "squares", min: 4, max: 15 },
  { kind: "tables", min: 3, max: 12 },
  { kind: "priorities", min: 2, max: 12 },
  { kind: "relativeMul", min: 2, max: 9 },
  { kind: "cubes", min: 2, max: 6 },
  { kind: "complement", min: 5, max: 100 },
];

export function flashRound(turn: number, seen: Set<string>, rand: Rand = Math.random) {
  const question = drawQuestion(ROUNDS[turn % ROUNDS.length], 3, seen, rand);
  const value = "decimal" in question ? (question.value as number) : 0;
  const choices = [value];
  for (const gap of [1, -1, 10, -10, 2, -2]) {
    if (choices.length === 4) break;
    // Un leurre ne change pas de signe sans raison.
    if (value >= 0 && value + gap < 0) continue;
    choices.splice(between(rand, 0, choices.length), 0, value + gap);
  }
  return { question: { ...question, value }, choices };
}
