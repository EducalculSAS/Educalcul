import type { EmblemKind } from "@/components/Emblem3D";
import type { PuzzleKey } from "./puzzles";

export type GameKey = "mathador" | PuzzleKey;

export interface GameInfo {
  /** Aussi le segment d'URL : /child/minigames/<gameType>. */
  gameType: GameKey;
  label: string;
  /** Libellé court (onglets du classement). */
  short: string;
  emblem: EmblemKind;
  pitch: string;
  rules: string[];
}

/** Tout ce qui décrit un mini-jeu à l'écran : une seule source pour le catalogue, l'écran de jeu, le classement et l'admin. */
export const GAMES: GameInfo[] = [
  {
    gameType: "fil", label: "Le Fil d'Ariane", short: "Fil", emblem: "compass",
    pitch: "Relie les calculs du plus petit au plus grand.",
    rules: ["Passe par toutes les cases.", "Reviens en arrière pour défaire."],
  },
  {
    gameType: "temples", label: "Les Temples", short: "Temples", emblem: "blocks",
    pitch: "Chaque chiffre une fois par ligne et colonne.",
    rules: ["Chaque zone donne le résultat écrit.", "Touche une case pour changer le chiffre."],
  },
  {
    gameType: "parcelles", label: "Les Parcelles", short: "Parcelles", emblem: "puzzle",
    pitch: "Un rectangle par nombre, à sa taille.",
    rules: ["Glisse pour tracer.", "Touche pour effacer."],
  },
  {
    gameType: "mathador", label: "Mathador", short: "Mathador", emblem: "target",
    pitch: "Atteins la cible avec les cinq nombres.",
    rules: ["+ et × : 1 point, − : 2, ÷ : 3.", "Les quatre opérations : 13 points."],
  },
];

/** Nom d'un jeu dans l'historique : les anciens jeux y restent. */
export const GAME_LABELS: Record<string, string> = {
  fil: "Le Fil d'Ariane", temples: "Les Temples", parcelles: "Les Parcelles", mathador: "Mathador",
  calcul_mental: "Calcul mental", enigmes: "Énigmes", suites: "Suites", langues: "Maths en langues",
};

export const GAME_BY_KEY: Record<GameKey, GameInfo> = Object.fromEntries(GAMES.map((g) => [g.gameType, g])) as Record<GameKey, GameInfo>;

/** « 1 min 12 s », « 48 s ». */
export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return null;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m} min ${String(s).padStart(2, "0")} s` : `${s} s`;
}

/** Chronomètre : « 1:07 ». */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const scoreLabel = (score: number) => `${score} point${score > 1 ? "s" : ""}`;

/** Résultat à partager, sans rien dévoiler de la grille. */
export function shareText(game: GameInfo, opts: { date: string; score: number; durationSeconds?: number | null; streak?: number }): string {
  const [y, m, d] = opts.date.split("-");
  const time = formatDuration(opts.durationSeconds);
  return [
    `Educalcul · ${game.label} du ${d}/${m}/${y}`,
    `${scoreLabel(opts.score)}${time ? ` en ${time}` : ""}${opts.streak && opts.streak > 1 ? ` · série de ${opts.streak} jours` : ""}`,
  ].join("\n");
}
