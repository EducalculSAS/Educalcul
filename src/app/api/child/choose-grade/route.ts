import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { requireRole } from "@/lib/apiAuth";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { needsGradeChoice, resolveGradeChoice } from "@/lib/gradePromotion";

// Choix de voie obligatoire pour un élève qui sort de Seconde ou de Première sans
// spécialité après un passage de classe automatique (voir gradePromotionRun.ts) — c'est
// l'élève qui choisit à sa prochaine connexion, pas un adulte.
export async function POST(req: Request) {
  try {
    const me = await requireRole(req, ["child"]);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, grade_level, needs_grade_choice, extra_levels")
      .eq("id", me.id)
      .maybeSingle();
    if (!user || !user.needs_grade_choice || !needsGradeChoice(user.grade_level)) {
      return NextResponse.json({ error: "Aucun choix de niveau en attente." }, { status: 400 });
    }

    const result = resolveGradeChoice(user.grade_level, user.extra_levels, body?.choice, body?.expertes);
    if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });

    const { error } = await supabaseAdmin
      .from("users")
      .update({ grade_level: result.gradeLevel, extra_levels: result.extraLevels, needs_grade_choice: false, specialties_chosen_at: new Date().toISOString() })
      .eq("id", user.id);
    if (error) return NextResponse.json({ error: sanitizeErrorMessage(error.message) }, { status: 500 });

    return NextResponse.json({ success: true, gradeLevel: result.gradeLevel });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
