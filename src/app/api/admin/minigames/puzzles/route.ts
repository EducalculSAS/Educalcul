import { NextResponse } from "next/server";
import { requireRole } from "@/lib/apiAuth";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sanitizeErrorMessage } from "@/lib/safeError";
import { auditLog, AuditAction } from "@/lib/auditLog";
import { parisDay } from "@/lib/parisDate";
import { BANDS, dailyPuzzle, isPuzzleKey, SETTINGS_KEY, type Band, type PuzzleKey } from "@/lib/minigames/puzzles";
import { loadPuzzleSettings } from "@/lib/minigames/puzzles/store";

export const dynamic = "force-dynamic";

/** La grille du jour d'un jeu, telle que les élèves d'un cycle la reçoivent. */
export async function GET(req: Request) {
  if (!(await requireRole(req, ["admin"]))) return NextResponse.json({ error: "Réservé aux administrateurs" }, { status: 403 });
  const url = new URL(req.url);
  const game = url.searchParams.get("game");
  const band = BANDS.find((b) => b.id === url.searchParams.get("band"))?.id as Band | undefined;
  if (!isPuzzleKey(game) || !band) return NextResponse.json({ error: "Jeu ou cycle inconnu." }, { status: 400 });
  return NextResponse.json({ puzzle: dailyPuzzle(game, parisDay(), band, (await loadPuzzleSettings())[game]).puzzle });
}

/** Règle la difficulté d'un jeu, ou tire une autre grille pour aujourd'hui. Les parties déjà ouvertes gardent la leur. */
export async function PUT(req: Request) {
  const admin = await requireRole(req, ["admin"]);
  if (!admin) return NextResponse.json({ error: "Réservé aux administrateurs" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!isPuzzleKey(body?.game)) return NextResponse.json({ error: "Jeu inconnu." }, { status: 400 });
  const settings = await loadPuzzleSettings();
  const game = settings[body.game as PuzzleKey];
  if (body.redraw === true) game.salt += 1;
  else if ([-1, 0, 1].includes(body.difficulty)) game.difficulty = body.difficulty;
  else return NextResponse.json({ error: "Réglage illisible." }, { status: 400 });

  const { error } = await supabaseAdmin
    .from("app_settings")
    .upsert({ key: SETTINGS_KEY, value: JSON.parse(JSON.stringify(settings)), updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) return NextResponse.json({ error: sanitizeErrorMessage(error.message) }, { status: 500 });

  await auditLog({ action: AuditAction.CONTENT_UPDATED, adminId: admin.id, targetType: SETTINGS_KEY, details: { game: body.game, ...game } }, req).catch(() => {});
  return NextResponse.json({ settings });
}
