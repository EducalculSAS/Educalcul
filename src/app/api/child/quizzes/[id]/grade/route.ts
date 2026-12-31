import { quietResponse } from "@/lib/quietGuard";
import { parseList } from "@/lib/validate";
import { sameSelection } from "@/lib/multipleChoice";
import { getContentAccess } from "@/lib/access/content";
import { consumeCorrection, CORRECTION_QUOTA_MESSAGE } from "@/lib/access/quota";
import { questionSchema } from "@/lib/schemas";
import { NextResponse } from "next/server";
import type { Question } from "@/components/admin/QuizBuilder";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { gradeFreeAnswer } from "@/lib/gradeFreeAnswer";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { recordResults } from "@/lib/srs";
import { recordFirstGrades } from "@/lib/gradedAnswers";
import { parseVariantId } from "@/lib/variants";
import { openVariant } from "@/lib/recoveryStore";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require a valid session: the AI grader costs money — no anonymous calls.
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const rest = await quietResponse(me);
    if (rest) return rest;

    // Limite anti-abus (la correction IA coûte des crédits)
    const cfg = RATE_LIMITS["ai:grade"];
    const rl = await rateLimitWithBackoff(`ai:grade:${me.authId}`, cfg.maxAttempts, cfg.windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop de corrections, réessaie plus tard." }, { status: 429 });
    }

    const { id } = await params;
    // « 12~v » : la variante de rattrapage du quiz 12 ; ses verdicts restent sous cet identifiant.
    const { id: contentId, variant } = parseVariantId(id);
    const body = await req.json();
    const { question_id, answer, level } = body;

    let targetQuestion: Pick<Question, "text" | "correctAnswer" | "explanation" | "points" | "type" | "id"> | null = null;
    let maxPoints = 1;
    let dbLevel: string | null = null;

    if (id === "preview") {
      if (me.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      // Prévisualisation admin : les données de la question viennent du corps
      // (pas encore enregistrées en base), on leur fait confiance ici.
      const { question, correctAnswer, explanation, points } = body;
      targetQuestion = { id: "preview", text: question, correctAnswer, explanation, points: points || 1, type: "text_input" };
      maxPoints = points || 1;
    } else {
      const { data: quiz, error: qzError } = await supabaseAdmin
        .from("quizzes")
        .select("content_json, level, difficulty_level, status, course_id")
        .eq("id", contentId)
        .single();
      if (qzError || !quiz) {
        return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
      }
      if (me.role !== "admin" && quiz.status !== "published") {
        return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
      }
      if (variant) {
        const open = me.role === "child" ? await openVariant(me.id, "quiz", contentId) : null;
        if (!open) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
        quiz.content_json = open.content;
      }
      const questions: Question[] = parseList(questionSchema, quiz.content_json, "quizzes.content_json");
      targetQuestion = questions.find((q) => q.id === question_id) || null;
      if (!targetQuestion) {
        return NextResponse.json({ error: "Question not found" }, { status: 404 });
      }
      maxPoints = targetQuestion.points || 1;
      dbLevel = quiz.level || null;

      // Même règle que la page du quiz, refaite ici : la route s'appelle aussi sans la page.
      if (!(await getContentAccess(me.authId)).canQuiz({ id: contentId, course_id: quiz.course_id, difficulty_level: quiz.difficulty_level })) {
        return NextResponse.json({ error: "Ce contenu est réservé aux plans payants." }, { status: 403 });
      }
    }

    let score = 0;
    let isCorrect = false;
    let feedback = "";
    let commentToken: string | undefined;

    if (targetQuestion.type === "text_input" || targetQuestion.type === "impossible_search") {
      // Quota épuisé : sans verdict, la question vaut 0 et reste au barème (contrairement à une panne de l'IA).
      if (!(await consumeCorrection(me.authId))) return NextResponse.json({ unavailable: true, quota: true, feedback: CORRECTION_QUOTA_MESSAGE });
      // Même correction que les exercices et les mini-exercices (gradeFreeAnswer).
      const r = await gradeFreeAnswer({
        question: targetQuestion.text || "",
        correctAnswer: targetQuestion.correctAnswer ?? "",
        studentAnswer: answer,
        explanation: targetQuestion.explanation,
        // Niveau BDD prioritaire sur le client pour un vrai quiz.
        level: dbLevel || level || "6ème",
        maxPoints,
        mode: targetQuestion.type === "impossible_search" ? "justification" : "numeric",
      });
      if (r.unavailable) {
        // Non notée : barème 0, retirée de la note de la tentative.
        if (me.role === "child" && id !== "preview" && question_id !== undefined && question_id !== null) {
          await recordFirstGrades(me.id, "quiz", id, [{ blockId: String(question_id), score: 0, maxScore: 0, isCorrect: false }]);
        }
        return NextResponse.json({ unavailable: true, feedback: r.feedback });
      }
      isCorrect = r.is_correct;
      score = r.score;
      feedback = r.feedback;
      commentToken = r.comment_token;
    } else if (targetQuestion.type === "multiple_choice") {
      isCorrect = sameSelection(targetQuestion.correctAnswer, answer);
      score = isCorrect ? maxPoints : 0;
      feedback = isCorrect ? "Bonne réponse !" : "Ce n'est pas la bonne réponse.";
    } else {
      isCorrect = String(answer) === String(targetQuestion.correctAnswer);
      score = isCorrect ? maxPoints : 0;
      feedback = isCorrect ? "Bonne réponse !" : "Ce n'est pas la bonne réponse.";
    }

    // Verdict gardé côté serveur : la note de la tentative en est la somme (voir /api/child/activities).
    let waiting = false;
    if (me.role === "child" && id !== "preview" && question_id !== undefined && question_id !== null) {
      const free = targetQuestion.type === "text_input" || targetQuestion.type === "impossible_search";
      const row = { blockId: String(question_id), score, maxScore: maxPoints, isCorrect, retry: free && body.retry === true };
      const kept = (await recordFirstGrades(me.id, "quiz", id, [row])).get(row.blockId);
      waiting = !!kept?.provisional;
      if (kept && !waiting && (kept.score !== score || kept.isCorrect !== isCorrect)) {
        score = kept.score;
        isCorrect = kept.isCorrect;
        feedback = "Tu as déjà vu la correction : ta première réponse est gardée.";
        commentToken = undefined;
      }
    }

    // Carnet d'erreurs : une question de quiz ratée y entre aussi (jamais pour l'aperçu admin).
    if (!waiting && !variant && id !== "preview" && question_id !== undefined && question_id !== null) {
      await recordResults(me.id, [{ kind: "quiz", ref: id, block: String(question_id), correct: isCorrect }], { review: false }).catch(() => {});
    }

    return NextResponse.json({
      score,
      max_score: maxPoints,
      is_correct: isCorrect,
      feedback,
      comment_token: commentToken,
      // Premier essai manqué : pas de solution avant le second.
      reveal: waiting ? undefined : { correctAnswer: targetQuestion.correctAnswer, explanation: targetQuestion.explanation },
    });
  } catch (error: unknown) {
    console.error("Error grading quiz question:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
