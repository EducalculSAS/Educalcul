import type { EmblemKind } from "@/components/Emblem3D";
import { parisDay } from "@/lib/parisDate";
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
    pitch: "Un seul trait pour traverser tout le labyrinthe.",
    rules: [
      "Glisse ton doigt depuis le plus petit calcul.",
      "Passe par toutes les cases, sans croiser ton fil.",
      "Les calculs se visitent du plus petit au plus grand.",
      "Reviens en arrière pour défaire.",
    ],
  },
  {
    gameType: "temples", label: "Les Temples", short: "Temples", emblem: "blocks",
    pitch: "Des chiffres à placer, des opérations à respecter.",
    rules: [
      "Chaque ligne et chaque colonne contient chaque chiffre une seule fois.",
      "Dans un temple, les chiffres donnent le résultat avec l'opération écrite.",
      "Touche une case pour faire défiler les chiffres (ou tape au clavier).",
    ],
  },
  {
    gameType: "parcelles", label: "Les Parcelles", short: "Parcelles", emblem: "puzzle",
    pitch: "Partage tout le terrain en rectangles.",
    rules: [
      "Chaque rectangle contient un seul nombre.",
      "Son nombre de cases vaut le résultat du calcul.",
      "Glisse d'un coin à l'autre pour tracer, touche un rectangle pour l'effacer.",
    ],
  },
  {
    gameType: "mathador", label: "Mathador", short: "Mathador", emblem: "target",
    pitch: "Cinq nombres, une cible : trouve le compte juste.",
    rules: [
      "Choisis un nombre, une opération, puis un second nombre.",
      "Le résultat remplace les deux nombres : continue jusqu'à tomber sur la cible.",
      "Addition et multiplication : 1 point. Soustraction : 2 points. Division : 3 points.",
      "Les quatre opérations dans la même solution, c'est le coup Mathador : 13 points.",
    ],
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

/** Secondes avant la prochaine grille : elle change à minuit, heure de Paris (parisDay), comme côté serveur. */
export function secondsToNextSheet(now: Date = new Date()): number {
  const today = parisDay(now);
  // Première seconde (à la minute près) qui tombe le lendemain à Paris, changements d'heure compris.
  let low = 0;
  let high = 26 * 60;
  const base = now.getTime() - (now.getTime() % 60_000);
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (parisDay(base + mid * 60_000) === today) low = mid;
    else high = mid;
  }
  return Math.max(0, Math.round((base + high * 60_000 - now.getTime()) / 1000));
}

/** « 5 h 12 min », « 48 min ». */
export function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h} h ${String(m).padStart(2, "0")} min`;
  return m > 0 ? `${m} min` : "moins d'une minute";
}
