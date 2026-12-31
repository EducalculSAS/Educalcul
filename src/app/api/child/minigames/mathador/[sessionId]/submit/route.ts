import { quietResponse } from "@/lib/quietGuard";
import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { alreadyCompletedToday } from "@/lib/minigames/oncePerDay";
import { verifyMathadorSolution, type MathadorStep } from "@/lib/minigames/mathador";

/** Termine une partie de Mathador : rejoue et vérifie la séquence d'étapes
 * envoyée par le joueur contre le tirage réel stocké en base (jamais le score
 * envoyé par le client) — anti-triche. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  try {
    const me = await getAuthenticatedUser(request);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    const { sessionId } = await params;
    const body = await request.json();
    const steps: MathadorStep[] = Array.isArray(body?.steps) ? body.steps : [];
    const durationSeconds = Number.isFinite(body?.durationSeconds) ? Math.max(0, Math.floor(body.durationSeconds)) : null;

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("auth_id", me.authId)
      .maybeSingle();
    if (!user) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

    const { data: session } = await supabaseAdmin
      .from("minigame_sessions")
      .select("id, user_id, game_type, status, content_json")
      .eq("id", sessionId)
      .maybeSingle();

    if (!session || session.game_type !== "mathador") {
      return NextResponse.json({ error: "Partie introuvable" }, { status: 404 });
    }
    if (session.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (session.status !== "in_progress") {
      return NextResponse.json({ error: "Cette partie est déjà terminée." }, { status: 400 });
    }

    if (await alreadyCompletedToday(user.id, "mathador")) {
      return NextResponse.json({ error: "Tu as déjà fait Mathador aujourd'hui, reviens demain !" }, { status: 400 });
    }

    const { numbers, target, maxScore } = session.content_json as { numbers: number[]; target: number; maxScore?: number };
    const abandoned = steps.length === 0;
    const result = abandoned
      ? { valid: false, score: 0, reason: "Partie abandonnée." }
      : verifyMathadorSolution(numbers, target, steps);

    await supabaseAdmin
      .from("minigame_sessions")
      .update({
        answer_json: { steps, valid: result.valid, reason: result.reason },
        score: result.score,
        max_score: maxScore ?? null,
        duration_seconds: durationSeconds,
        status: abandoned ? "abandoned" : "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", sessionId);

    // Le meilleur score possible du tirage n'est dévoilé qu'une fois la partie close.
    return NextResponse.json({ valid: result.valid, score: result.score, reason: result.reason, maxScore: maxScore ?? null, durationSeconds, abandoned });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
