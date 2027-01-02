import type { Rect } from "./parcelles";
import type { PuzzleKey } from "./index";

export const HINT_DELAY = 15; // secondes entre deux indices

export interface Hint {
  answer: number[] | Rect[];
  text: string;
}

const list = <T>(v: unknown): T[] => (Array.isArray(v) ? v : []);
const same = (a: Rect, b: Rect) => a.r === b.r && a.c === b.c && a.w === b.w && a.h === b.h;
const touches = (a: Rect, b: Rect) => a.r < b.r + b.h && b.r < a.r + a.h && a.c < b.c + b.w && b.c < a.c + a.w;

/** Rapproche la réponse en cours de la solution d'un petit pas ; null s'il n'y a plus rien à montrer. */
export function applyHint(game: PuzzleKey, solution: unknown, current: unknown): Hint | null {
  if (!Array.isArray(solution)) return null;
  if (game === "fil") {
    const path = solution as number[], drawn = list<number>(current);
    let good = 0;
    while (good < drawn.length && drawn[good] === path[good]) good++;
    if (good === path.length) return null;
    return { answer: path.slice(0, good + 3), text: good < drawn.length ? "Ton fil s'égarait : le voici remis sur la bonne voie." : "Le fil avance de quelques cases." };
  }
  if (game === "temples") {
    const grid = solution as number[];
    const filled = list<number>(current);
    let cell = grid.findIndex((v, i) => !!filled[i] && filled[i] !== v);
    const wrong = cell >= 0;
    if (!wrong) cell = grid.findIndex((_, i) => !filled[i]);
    if (cell < 0) return null;
    const size = Math.sqrt(grid.length);
    return {
      answer: grid.map((v, i) => (i === cell ? v : filled[i] || 0)),
      text: `${wrong ? "Un chiffre corrigé" : "Un chiffre placé"} : ligne ${Math.floor(cell / size) + 1}, colonne ${(cell % size) + 1}.`,
    };
  }
  const drawn = list<Rect>(current).filter(Boolean);
  const missing = (solution as Rect[]).find((s) => !drawn.some((r) => same(r, s)));
  if (!missing) return null;
  return { answer: [...drawn.filter((r) => !touches(r, missing)), missing], text: "Une parcelle est tracée pour toi." };
}
