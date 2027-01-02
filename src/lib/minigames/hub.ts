import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { addDays, parisDay } from "@/lib/parisDate";
import { getStreaksForGames } from "@/lib/minigames/streaks";
import { GAMES, type GameKey } from "@/lib/minigames/catalog";
import type { Puzzle } from "@/lib/minigames/puzzles";

export interface TodayPlay { score: number; maxScore: number | null; durationSeconds: number | null }

export interface HubGame {
  gameType: GameKey;
  streak: number;
  /** Partie du jour terminée, sinon null. */
  today: TodayPlay | null;
}

export interface MinigamesHub {
  day: string;
  games: HubGame[];
  /** Jeux terminés aujourd'hui. */
  doneToday: number;
  weekPoints: number;
  weekPlays: number;
  /** Les 7 derniers jours, du plus ancien à aujourd'hui : nombre de parties terminées. */
  last7: { day: string; plays: number }[];
  /** Plus longue série en cours, tous jeux confondus. */
  bestStreak: number;
}

/** Tout ce que le catalogue des mini-jeux affiche pour un élève, en deux lectures. */
export async function loadMinigamesHub(userId: number): Promise<MinigamesHub> {
  const day = parisDay();
  const days = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));
  const keys = GAMES.map((g) => g.gameType);

  const [streaks, { data: recent }] = await Promise.all([
    getStreaksForGames(userId, keys).catch(() => ({} as Record<string, number>)),
    supabaseAdmin
      .from("minigame_sessions")
      .select("game_type, score, max_score, duration_seconds, created_at")
      .eq("user_id", userId)
      .eq("status", "completed")
      // Un jour de marge : minuit à Paris tombe la veille en temps universel.
      .gte("created_at", `${addDays(days[0], -1)}T00:00:00.000Z`)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);
  const rows = (recent || []).filter((r) => days.includes(parisDay(r.created_at!)));

  const todayByGame = new Map<string, TodayPlay>();
  const playsByDay = new Map<string, number>();
  let weekPoints = 0;
  for (const r of rows) {
    const d = parisDay(r.created_at!);
    playsByDay.set(d, (playsByDay.get(d) || 0) + 1);
    weekPoints += r.score || 0;
    if (d === day && !todayByGame.has(r.game_type)) {
      todayByGame.set(r.game_type, { score: r.score || 0, maxScore: r.max_score ?? null, durationSeconds: r.duration_seconds ?? null });
    }
  }

  const games: HubGame[] = GAMES.map((g) => ({
    gameType: g.gameType,
    streak: streaks[g.gameType] || 0,
    today: todayByGame.get(g.gameType) ?? null,
  }));
  const last7 = days.map((d) => ({ day: d, plays: playsByDay.get(d) || 0 }));

  return {
    day,
    games,
    doneToday: games.filter((g) => g.today).length,
    weekPoints,
    weekPlays: rows.length,
    last7,
    bestStreak: Math.max(0, ...games.map((g) => g.streak)),
  };
}

export interface PuzzleResult { kind: "puzzle"; score: number; durationSeconds: number | null; puzzle: Puzzle; answer: unknown }
export interface MathadorResult {
  kind: "mathador";
  valid: boolean;
  score: number;
  maxScore: number | null;
  durationSeconds: number | null;
  reason?: string;
  target: number;
  numbers: number[];
  steps: { a: number; b: number; op: string; result: number }[];
}

/** Série du jeu et partie du jour déjà terminée : l'écran de jeu s'ouvre directement sur le résultat. */
export async function loadGameEntry(userId: number, gameType: GameKey): Promise<{ streak: number; result: PuzzleResult | MathadorResult | null }> {
  const day = parisDay();
  const [streaks, { data: latest }] = await Promise.all([
    getStreaksForGames(userId, [gameType]).catch(() => ({} as Record<string, number>)),
    supabaseAdmin
      .from("minigame_sessions")
      .select("score, max_score, duration_seconds, content_json, answer_json, created_at")
      .eq("user_id", userId)
      .eq("game_type", gameType)
      .eq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  const session = latest && parisDay(latest.created_at!) === day ? latest : null;
  const streak = streaks[gameType] || 0;
  if (!session) return { streak, result: null };

  if (gameType === "mathador") {
    const content = (session.content_json || {}) as { numbers?: number[]; target?: number; maxScore?: number };
    const answer = (session.answer_json || {}) as { steps?: MathadorResult["steps"]; valid?: boolean; reason?: string };
    return {
      streak,
      result: {
        kind: "mathador",
        valid: answer.valid === true,
        score: session.score || 0,
        maxScore: content.maxScore ?? session.max_score ?? null,
        durationSeconds: session.duration_seconds ?? null,
        reason: answer.reason,
        target: content.target ?? 0,
        numbers: content.numbers ?? [],
        steps: Array.isArray(answer.steps) ? answer.steps : [],
      },
    };
  }

  return {
    streak,
    result: {
      kind: "puzzle",
      score: session.score || 0,
      durationSeconds: session.duration_seconds ?? null,
      puzzle: (session.content_json as unknown as { puzzle: Puzzle }).puzzle,
      answer: (session.answer_json as unknown as { answer?: unknown } | null)?.answer,
    },
  };
}
