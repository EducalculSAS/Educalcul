import { quietResponse } from "@/lib/quietGuard";
import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { checkMinigames } from "@/lib/access/quota";
import { generateMathadorPuzzle, mathadorPuzzleSignature } from "@/lib/minigames/mathador";

import { alreadyCompletedToday, closeOpenSessions, openSessionToday } from "@/lib/minigames/oncePerDay";

const RECENT_TIRAGES_TO_AVOID = 15;
import { gradeLevelToMinigameCode } from "@/lib/minigames/levels";

/** Démarre une partie de Mathador : vérifie la limite quotidienne, tire un
 * tirage garanti solvable, crée la session en base. La cible max atteignable
 * n'est PAS renvoyée au client (seulement numbers/target) — seul le nombre de
 * points marqués par le joueur compte, calculé côté serveur à la soumission. */
export async function POST(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    const config = RATE_LIMITS["minigames:play"];
    const rl = await rateLimitWithBackoff(`minigames:play:${me.id}`, config.maxAttempts, config.windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop de parties lancées, réessaie dans un instant." }, { status: 429 });
    }

    const access = await checkMinigames(me.authId, "mathador");
    if (!access.allowed) {
      return NextResponse.json({ error: access.reason }, { status: 403 });
    }

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, grade_level")
      .eq("auth_id", me.authId)
      .maybeSingle();
    if (!user) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

    const gradeLevel = user.grade_level || "6eme";

    // Une seule partie de Mathador par jour, comme les jeux à paliers —
    // évite d'épuiser trop vite la réserve de tirages "jamais rejoués
    // récemment" (RECENT_TIRAGES_TO_AVOID) en rejouant en boucle.
    if (await alreadyCompletedToday(user.id, "mathador")) {
      return NextResponse.json({ error: "Tu as déjà fait Mathador aujourd'hui, reviens demain !" }, { status: 400 });
    }

    const open = await openSessionToday(user.id, "mathador");
    if (open) {
      const { numbers, target } = open.content_json as { numbers: number[]; target: number };
      return NextResponse.json({ sessionId: open.id, numbers, target, startedAt: open.created_at, levelCode: gradeLevelToMinigameCode(gradeLevel), remaining: access.remaining });
    }

    // Évite de retirer un tirage déjà joué récemment par ce même enfant —
    // ne s'applique qu'à ses propres parties, pas de collision inter-enfants.
    const { data: recentSessions } = await supabaseAdmin
      .from("minigame_sessions")
      .select("content_json")
      .eq("user_id", user.id)
      .eq("game_type", "mathador")
      .order("created_at", { ascending: false })
      .limit(RECENT_TIRAGES_TO_AVOID);

    const avoidSignatures = new Set(
      (recentSessions || [])
        .map((s) => s.content_json as { numbers?: number[]; target?: number })
        .filter((c) => Array.isArray(c?.numbers) && typeof c?.target === "number")
        .map((c) => mathadorPuzzleSignature(c.numbers as number[], c.target as number)),
    );

    const puzzle = generateMathadorPuzzle(200, avoidSignatures);

    await closeOpenSessions(user.id, "mathador");
    const { data: session, error } = await supabaseAdmin
      .from("minigame_sessions")
      .insert({
        user_id: user.id,
        game_type: "mathador",
        grade_level: gradeLevel,
        content_json: { numbers: puzzle.numbers, target: puzzle.target, maxScore: puzzle.maxScore },
        status: "in_progress",
      })
      .select("id")
      .single();

    if (error || !session) {
      return NextResponse.json({ error: sanitizeErrorMessage(error?.message || "Impossible de démarrer la partie.") }, { status: 500 });
    }

    return NextResponse.json({
      sessionId: session.id,
      numbers: puzzle.numbers,
      target: puzzle.target,
      levelCode: gradeLevelToMinigameCode(gradeLevel),
      remaining: access.remaining,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
