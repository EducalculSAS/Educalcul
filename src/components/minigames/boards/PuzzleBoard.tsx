"use client";

import type { Puzzle, PuzzleKey } from "@/lib/minigames/puzzles";
import type { FilPuzzle } from "@/lib/minigames/puzzles/fil";
import type { ParcellesPuzzle, Rect } from "@/lib/minigames/puzzles/parcelles";
import type { TemplesPuzzle } from "@/lib/minigames/puzzles/temples";
import FilBoard from "./FilBoard";
import ParcellesBoard from "./ParcellesBoard";
import TemplesBoard from "./TemplesBoard";

/** Réponse en cours : le fil, les chiffres ou les rectangles selon le jeu. */
export type Answer = number[] | Rect[];

export const emptyAnswer = (game: PuzzleKey, puzzle: Puzzle): Answer => (game === "temples" ? Array<number>(puzzle.size ** 2).fill(0) : []);

/** La grille est assez remplie pour qu'une erreur mérite d'être signalée. */
export function isFull(game: PuzzleKey, puzzle: Puzzle, answer: Answer): boolean {
  if (game === "fil") return answer.length === puzzle.size ** 2;
  if (game === "temples") return (answer as number[]).every(Boolean);
  return (answer as Rect[]).reduce((n, r) => n + r.w * r.h, 0) === puzzle.size ** 2;
}

export default function PuzzleBoard({ game, puzzle, value, onChange }: { game: PuzzleKey; puzzle: Puzzle; value: Answer; onChange?: (answer: Answer) => void }) {
  if (game === "fil") return <FilBoard puzzle={puzzle as FilPuzzle} value={value as number[]} onChange={onChange} />;
  if (game === "temples") return <TemplesBoard puzzle={puzzle as TemplesPuzzle} value={value as number[]} onChange={onChange} />;
  return <ParcellesBoard puzzle={puzzle as ParcellesPuzzle} value={value as Rect[]} onChange={onChange} />;
}
