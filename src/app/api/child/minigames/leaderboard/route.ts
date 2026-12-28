import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { loadLeaderboard } from "@/lib/minigames/leaderboard";

/** Classement d'un jeu (voir `loadLeaderboard`). */
export async function GET(request: Request) {
  try {
    const me = await getAuthenticatedUser(request);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const board = await loadLeaderboard(me.id, searchParams.get("gameType") || "mathador", searchParams.get("period") === "week" ? "week" : "all");
    if (!board) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });
    return NextResponse.json(board);
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
