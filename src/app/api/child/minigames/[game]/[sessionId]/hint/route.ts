import { NextResponse } from "next/server";
import { quietResponse } from "@/lib/quietGuard";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { isPuzzleKey } from "@/lib/minigames/puzzles";
import { hintPuzzle } from "@/lib/minigames/puzzleSession";

/** Un indice toutes les 15 secondes. */
export async function POST(req: Request, { params }: { params: Promise<{ game: string; sessionId: string }> }) {
  try {
    const { game, sessionId } = await params;
    if (!isPuzzleKey(game)) return NextResponse.json({ error: "Jeu inconnu." }, { status: 404 });
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    const body = await req.json().catch(() => null);
    return await hintPuzzle(me.authId, game, sessionId, body?.answer);
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
