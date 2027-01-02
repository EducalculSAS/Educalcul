import "server-only";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { checkMinigames } from "@/lib/access/quota";
import { parisDay } from "@/lib/parisDate";
import { alreadyCompletedToday, openSessionToday } from "./oncePerDay";
import { bandOf, checkPuzzle, dailyPuzzle, PUZZLE_SCORE, type Puzzle, type PuzzleKey } from "./puzzles";
import { loadPuzzleSettings } from "./puzzles/store";
import { applyHint, HINT_DELAY } from "./puzzles/hint";

const DONE = "Tu as déjà réussi cette grille aujourd'hui, reviens demain.";
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function findUser(authId: string) {
  const { data } = await supabaseAdmin.from("users").select("id, grade_level").eq("auth_id", authId).maybeSingle();
  return data;
}

/** Secondes avant le prochain indice, comptées depuis le dernier (ou depuis l'ouverture). */
const hintIn = (since: string) => Math.max(0, Math.ceil(HINT_DELAY - (Date.now() - new Date(since).getTime()) / 1000));

/** La grille est enregistrée dans la partie : un réglage changé dans la journée ne la modifie pas en cours de jeu. */
export async function startPuzzle(authId: string, game: PuzzleKey): Promise<NextResponse> {
  const user = await findUser(authId);
  if (!user) return fail("Compte introuvable", 404);
  if (await alreadyCompletedToday(user.id, game)) return fail(DONE, 400);

  const open = await openSessionToday(user.id, game);
  if (open) {
    const { puzzle } = open.content_json as unknown as { puzzle: Puzzle };
    const { data: last } = await supabaseAdmin.from("minigame_sessions").select("answer_json").eq("id", open.id).maybeSingle();
    const hintAt = (last?.answer_json as { hintAt?: string } | null)?.hintAt;
    return NextResponse.json({ sessionId: open.id, puzzle, startedAt: open.created_at, hintIn: hintIn(hintAt ?? open.created_at!) });
  }

  const access = await checkMinigames(authId, game);
  if (!access.allowed) return fail(access.reason ?? "Limite atteinte.", 403);

  const daily = dailyPuzzle(game, parisDay(), bandOf(user.grade_level), (await loadPuzzleSettings())[game]);
  const { data: session, error } = await supabaseAdmin
    .from("minigame_sessions")
    .insert({ user_id: user.id, game_type: game, grade_level: user.grade_level || "6eme", content_json: JSON.parse(JSON.stringify(daily)), status: "in_progress" })
    .select("id, created_at")
    .single();
  if (error || !session) return fail("Impossible de démarrer la partie.", 500);
  return NextResponse.json({ sessionId: session.id, puzzle: daily.puzzle, startedAt: session.created_at, hintIn: HINT_DELAY });
}

/** La solution est revérifiée ici ; le temps est compté par le serveur depuis l'ouverture. */
export async function submitPuzzle(authId: string, game: PuzzleKey, sessionId: string, answer: unknown): Promise<NextResponse> {
  const user = await findUser(authId);
  if (!user) return fail("Compte introuvable", 404);

  const { data: session } = await supabaseAdmin
    .from("minigame_sessions")
    .select("user_id, game_type, status, content_json, created_at")
    .eq("id", sessionId)
    .maybeSingle();
  if (!session || session.game_type !== game || session.user_id !== user.id) return fail("Partie introuvable", 404);
  if (session.status !== "in_progress" || (await alreadyCompletedToday(user.id, game))) return fail(DONE, 400);

  const { puzzle } = session.content_json as unknown as { puzzle: Puzzle };
  if (!checkPuzzle(game, puzzle, answer)) return fail("La grille n'est pas encore juste.", 400);

  const durationSeconds = Math.max(0, Math.round((Date.now() - new Date(session.created_at!).getTime()) / 1000));
  const { error } = await supabaseAdmin
    .from("minigame_sessions")
    .update({ answer_json: JSON.parse(JSON.stringify({ answer })), score: PUZZLE_SCORE, max_score: PUZZLE_SCORE, duration_seconds: durationSeconds, status: "completed", completed_at: new Date().toISOString() })
    .eq("id", sessionId);
  if (error) return fail("Ta réussite n'a pas pu être enregistrée.", 500);
  return NextResponse.json({ score: PUZZLE_SCORE, durationSeconds });
}

export async function hintPuzzle(authId: string, game: PuzzleKey, sessionId: string, answer: unknown): Promise<NextResponse> {
  const user = await findUser(authId);
  if (!user) return fail("Compte introuvable", 404);

  const { data: session } = await supabaseAdmin
    .from("minigame_sessions")
    .select("user_id, game_type, status, content_json, answer_json, created_at")
    .eq("id", sessionId)
    .maybeSingle();
  if (!session || session.game_type !== game || session.user_id !== user.id || session.status !== "in_progress") return fail("Partie introuvable", 404);

  const used = (session.answer_json ?? {}) as { hints?: number; hintAt?: string };
  const wait = hintIn(used.hintAt ?? session.created_at!);
  if (wait > 0) return fail(`Indice disponible dans ${wait} s.`, 429);

  const hint = applyHint(game, (session.content_json as { solution?: unknown }).solution, answer);
  if (!hint) return fail("Plus d'indice pour cette grille.", 400);
  const { error } = await supabaseAdmin
    .from("minigame_sessions")
    .update({ answer_json: { hints: (used.hints ?? 0) + 1, hintAt: new Date().toISOString() } })
    .eq("id", sessionId);
  if (error) return fail("L'indice n'a pas pu être donné.", 500);
  return NextResponse.json({ ...hint, hintIn: HINT_DELAY });
}
