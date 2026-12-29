import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";

/** Signal « cet élève a ce contenu sous les yeux ». Aucune durée reçue : la base la mesure (`add_study_time`). */
export async function POST(req: Request) {
  const me = await getAuthenticatedUser(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { kind, itemId, start } = (await req.json().catch(() => null)) ?? {};
  if (!["course", "exercise", "quiz"].includes(kind) || !Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  // Seul l'élève lui-même alimente son temps (pas un parent ou un admin qui ouvre un contenu).
  if (me.role !== "child") return NextResponse.json({ success: true });

  const { error } = await supabaseAdmin.rpc("add_study_time", { p_user: me.id, p_kind: kind, p_item: itemId, p_start: start === true });
  // PGRST202 : fonction absente, migration pas encore appliquée.
  if (error && error.code !== "PGRST202") console.error("[study-time]", error.message);
  return NextResponse.json({ success: !error });
}
