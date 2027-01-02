import { NextResponse } from "next/server";
import { quietResponse } from "@/lib/quietGuard";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { isPuzzleKey } from "@/lib/minigames/puzzles";
import { startPuzzle } from "@/lib/minigames/puzzleSession";

/** Ouvre (ou reprend) la grille du jour d'un jeu. */
export async function POST(req: Request, { params }: { params: Promise<{ game: string }> }) {
  try {
    const { game } = await params;
    if (!isPuzzleKey(game)) return NextResponse.json({ error: "Jeu inconnu." }, { status: 404 });
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    const limit = RATE_LIMITS["minigames:play"];
    const rl = await rateLimitWithBackoff(`minigames:play:${me.id}`, limit.maxAttempts, limit.windowMs);
    if (!rl.allowed) return NextResponse.json({ error: "Trop de parties lancées, réessaie dans un instant." }, { status: 429 });

    return await startPuzzle(me.authId, game);
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
