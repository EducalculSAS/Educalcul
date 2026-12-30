import { readJsonBody } from "@/lib/apiJson";
import { NextResponse } from "next/server";
import { gradeFreeAnswer } from "@/lib/gradeFreeAnswer";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { mayOpenCourse } from "@/lib/freeAccess";
import { findMiniExercise } from "@/lib/miniExercise";

export const maxDuration = 60;

// Borne la taille d'une image envoyée pour éviter d'engorger le modèle de vision.
const MAX_IMAGE_CHARS = 8 * 1024 * 1024; // ~8 Mo de base64

export async function POST(req: Request) {
  const me = await getAuthenticatedUser(req);
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Limite anti-abus (la correction IA coûte des crédits)
  const cfg = RATE_LIMITS["ai:grade"];
  const rl = await rateLimitWithBackoff(`ai:grade:${me.authId}`, cfg.maxAttempts, cfg.windowMs);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Trop de corrections, réessaie plus tard." }, { status: 429 });
  }

  const body = await readJsonBody(req);
  const { courseId, studentAnswer, level } = body;
  let { question, answer, explanation } = body;
  if (typeof studentAnswer === "string" && studentAnswer.length > MAX_IMAGE_CHARS) {
    return NextResponse.json({ error: "Réponse trop volumineuse." }, { status: 413 });
  }

  // Seul un mini-exercice d'un cours ouvert à l'élève est corrigé : énoncé et réponse viennent de la base.
  // (L'admin corrige aussi un aperçu pas encore enregistré.)
  if (me.role !== "admin") {
    const { data: course } = await supabaseAdmin.from("courses").select("content_json").eq("id", Number(courseId) || 0).eq("status", "published").maybeSingle();
    const found = findMiniExercise(course?.content_json, String(question ?? ""));
    if (!found || !(await mayOpenCourse({ ...me, parentId: me.parent_id }, courseId as string))) {
      return NextResponse.json({ error: "Question introuvable ou réservée aux formules payantes." }, { status: 403 });
    }
    ({ question, answer, explanation } = found);
  }

  // Même correction que les exercices et les quiz (gradeFreeAnswer).
  const r = await gradeFreeAnswer({
    question: String(question ?? ""),
    correctAnswer: typeof answer === "string" || Array.isArray(answer) ? (answer as string | string[]) : String(answer ?? ""),
    studentAnswer: typeof studentAnswer === "string" ? studentAnswer : String(studentAnswer ?? ""),
    explanation: typeof explanation === "string" ? explanation : undefined,
    level: typeof level === "string" && level ? level : "collège",
    maxPoints: 1,
  });
  return NextResponse.json(r);
}
