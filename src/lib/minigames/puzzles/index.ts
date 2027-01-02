/** Les jeux de grille : une fabrique et une vérification par jeu, les tailles par cycle et les réglages de l'admin. */
import { checkFil, generateFil, type FilPuzzle } from "./fil";
import { checkParcelles, generateParcelles, type ParcellesPuzzle } from "./parcelles";
import { checkTemples, generateTemples, type TemplesPuzzle } from "./temples";
import type { Band } from "./labels";
import { seededRand } from "./random";

export type { Band, FilPuzzle, ParcellesPuzzle, TemplesPuzzle };
export type PuzzleKey = "fil" | "temples" | "parcelles";
export type Puzzle = FilPuzzle | TemplesPuzzle | ParcellesPuzzle;
export const PUZZLE_KEYS: PuzzleKey[] = ["fil", "temples", "parcelles"];
export const isPuzzleKey = (v: unknown): v is PuzzleKey => PUZZLE_KEYS.includes(v as PuzzleKey);
export const PUZZLE_SCORE = 10;

export const BANDS: { id: Band; label: string }[] = [
  { id: "primaire", label: "Primaire" },
  { id: "college", label: "Collège" },
  { id: "lycee", label: "Lycée" },
];
export const bandOf = (gradeLevel: string | null): Band =>
  /^(cp|ce|cm)/.test(gradeLevel ?? "") ? "primaire" : /^[3-6]eme$/.test(gradeLevel ?? "6eme") ? "college" : "lycee";

/** Taille moyenne par cycle, puis bornes que la difficulté ne dépasse pas. */
const SIZES: Record<PuzzleKey, Record<Band, number>> = {
  fil: { primaire: 4, college: 5, lycee: 6 },
  temples: { primaire: 4, college: 5, lycee: 6 },
  parcelles: { primaire: 5, college: 6, lycee: 7 },
};

export type Difficulty = -1 | 0 | 1;
export interface PuzzleSetting {
  difficulty: Difficulty;
  /** « Changer la grille du jour » l'augmente : la graine change, la grille aussi. */
  salt: number;
}
export type PuzzleSettings = Record<PuzzleKey, PuzzleSetting>;
export const SETTINGS_KEY = "minigames";

export function normalizeSettings(raw: unknown): PuzzleSettings {
  const saved = (raw ?? {}) as Partial<Record<PuzzleKey, Partial<PuzzleSetting>>>;
  return Object.fromEntries(PUZZLE_KEYS.map((k) => {
    const d = saved[k]?.difficulty, salt = saved[k]?.salt;
    return [k, { difficulty: d === -1 || d === 1 ? d : 0, salt: Number.isInteger(salt) ? salt! : 0 }];
  })) as PuzzleSettings;
}

const GENERATORS = { fil: generateFil, temples: generateTemples, parcelles: generateParcelles };

/** La solution reste côté serveur : elle ne sert qu'aux indices. */
export function dailyPuzzle(game: PuzzleKey, day: string, band: Band, setting: PuzzleSetting): { puzzle: Puzzle; solution: unknown } {
  const size = SIZES[game][band] + setting.difficulty;
  return GENERATORS[game](size, band, seededRand(`${day}|${game}|${band}|${size}|${setting.salt}`));
}

export function checkPuzzle(game: PuzzleKey, puzzle: Puzzle, answer: unknown): boolean {
  if (game === "fil") return checkFil(puzzle as FilPuzzle, answer);
  if (game === "temples") return checkTemples(puzzle as TemplesPuzzle, answer);
  return checkParcelles(puzzle as ParcellesPuzzle, answer);
}
