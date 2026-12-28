import { parseList } from "@/lib/validate";
import { mayOpenCourse } from "@/lib/freeAccess";
import { attemptSummarySchema } from "@/lib/schemas";
import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { stripAnswers } from "@/lib/quizContent";
import { checkDifficultyAccess } from "@/lib/checkSubscription";
import { childMayOpen } from "@/lib/levelAccess";
import QuizDetailClient, { type QuizDetail } from "@/components/child/QuizDetailClient";
import type { AttemptSummary } from "@/types/attempts";

export default async function QuizDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pid?: string }>;
}) {
  const { id: quizId } = await params;

  // Le mode preview (ouvert depuis l'admin, contenu pas encore enregistré) —
  // transmis via une ligne content_previews temporaire, jamais via
  // localStorage. Réservé aux admins connectés.
  if (quizId === "preview") {
    const { pid } = await searchParams;
    const admin = await getServerUser();
    if (!admin || admin.role !== "admin") redirect("/auth/connexion");
    if (!pid) {
      return (
        <QuizDetailClient
          quizId={quizId}
          initialQuiz={null}
          initialAttemptsHistory={[]}
          initialAlreadyCompleted={false}
        />
      );
    }

    const { data: preview } = await supabaseAdmin
      .from("content_previews")
      .select("payload")
      .eq("id", pid)
      .eq("admin_id", admin.id)
      .eq("type", "quiz")
      .maybeSingle();

    return (
      <QuizDetailClient
        quizId={quizId}
        initialQuiz={(preview?.payload as QuizDetail | null) || null}
        initialAttemptsHistory={[]}
        initialAlreadyCompleted={false}
      />
    );
  }

  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");

  const [{ data: quizData, error }, { data: attemptRow }] = await Promise.all([
    supabaseAdmin
      .from("quizzes")
      .select(`*, courses (title), quiz_folders (name, color)`)
      .eq("id", quizId)
      .maybeSingle(),
    supabaseAdmin
      .from("user_quiz_attempts")
      .select("status, attempts_history")
      .eq("user_id", authUser.id)
      .eq("quiz_id", quizId)
      .maybeSingle(),
  ]);

  const quiz = error || !quizData ? null : stripAnswers(quizData);

  // Verrou de difficulté par plan — même règle que pour les exercices (voir
  // src/app/child/exercises/[id]/page.tsx et contexte du plan).
  // Un brouillon n'existe pas pour un élève : le catalogue ne le montre pas, et l'adresse directe non plus.
  if (quiz && authUser.role !== "admin" && quiz.status !== "published") redirect("/child/quiz");
  // Trois contrôles indépendants, lancés ensemble : niveau de l'élève (comme le catalogue), formule gratuite
  // (cours verrouillé ou contenu sans cours) et difficulté. Rien n'est affiché avant leurs réponses.
  if (quiz) {
    const [levelOk, planOk, { allowed }] = await Promise.all([
      childMayOpen(authUser, { kind: "quiz", id: quizId, level: quiz.level, folder_id: quiz.folder_id }, "quiz_folders"),
      mayOpenCourse(authUser, quiz.course_id),
      checkDifficultyAccess(authUser.authId, quiz.difficulty_level),
    ]);
    if (!levelOk || !planOk || !allowed) redirect("/child/quiz");
  }

  let attemptsHistory: AttemptSummary[] = [];
  let alreadyCompleted = false;
  if (quiz) {
    attemptsHistory = parseList(attemptSummarySchema, attemptRow?.attempts_history, "attempts_history");
    alreadyCompleted = attemptRow?.status === "completed";
  }

  return (
    <QuizDetailClient
      quizId={quizId}
      initialQuiz={quiz as QuizDetail | null}
      initialAttemptsHistory={attemptsHistory}
      initialAlreadyCompleted={alreadyCompleted}
    />
  );
}
