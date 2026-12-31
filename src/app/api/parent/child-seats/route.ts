import { NextResponse } from "next/server";
import { requireRole } from "@/lib/apiAuth";
import { saveSeatChoice } from "@/lib/access/childSeatsStore";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";

/** Le parent choisit quel enfant garde l'accès quand sa formule n'en comprend plus assez. */
export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ["parent"]);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    const body = await req.json().catch(() => null);
    const ids: unknown = body?.childIds;
    if (!Array.isArray(ids) || !ids.every((id) => Number.isInteger(id))) {
      return NextResponse.json({ error: "Choix illisible." }, { status: 400 });
    }
    const error = await saveSeatChoice(me.id, ids as number[]);
    return error ? NextResponse.json({ error }, { status: 409 }) : NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
