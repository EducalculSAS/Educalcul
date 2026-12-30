import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/apiAuth";
import { SCHOOL_LEVELS } from "@/lib/constants";
import { loadPreviewCatalog } from "@/lib/previewCatalog";
import { errMessage, sanitizeErrorMessage } from "@/lib/safeError";

/** `?level=3eme` : les contenus publiés du niveau, pour l'aperçu « ce qu'un élève voit ». Lecture seule. */
export async function GET(req: Request) {
  if (!(await requireSuperAdmin(req))) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const level = new URL(req.url).searchParams.get("level");
  if (!SCHOOL_LEVELS.some((l) => l.value === level)) return NextResponse.json({ error: "Niveau inconnu." }, { status: 400 });
  try {
    return NextResponse.json(await loadPreviewCatalog(level!));
  } catch (err) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
