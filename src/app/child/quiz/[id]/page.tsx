import { parseList } from "@/lib/validate";
import { getContentAccess } from "@/lib/access/content";
import { attemptSummarySchema } from "@/lib/schemas";
import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { stripAnswers } from "@/lib/quizContent";
import { findSimilar, openVariant } from "@/lib/recoveryStore";
import { variantId } from "@/lib/variants";
import { childMayOpen } from "@/lib/levelAccess";
import QuizDetailClient, { type QuizDetail } from "@/components/child/QuizDetailClient";
import type { AttemptSummary } from "@/types/attempts";

export default async function QuizDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pid?: string; variante?: string }>;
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
      .select(`*, courses (title, thumbnail_url), quiz_folders (name, color)`)
      .eq("id", quizId)
      .maybeSingle(),
    supabaseAdmin
      .from("user_quiz_attempts")
      .select("status, attempts_history, passed")
      .eq("user_id", authUser.id)
      .eq("quiz_id", quizId)
      .maybeSingle(),
  ]);

  const quiz = error || !quizData ? null : stripAnswers(quizData);

  // Un brouillon n'existe pas pour un élève : le catalogue ne le montre pas, et l'adresse directe non plus.
  if (quiz && authUser.role !== "admin" && quiz.status !== "published") redirect("/child/quiz");
  // Niveau de l'élève (comme le catalogue) et formule : rien n'est affiché avant leurs réponses.
  if (quiz) {
    const [levelOk, access] = await Promise.all([
      childMayOpen(authUser, { kind: "quiz", id: quizId, level: quiz.level, folder_id: quiz.folder_id }, "quiz_folders"),
      getContentAccess(authUser.authId),
    ]);
    if (!levelOk || !access.canQuiz(quiz)) redirect("/child/quiz");
  }

  // « Rattraper » : le même contenu avec d'autres nombres, dans le lecteur habituel, en un seul essai.
  const wanted = !!quiz && authUser.role === "child" && !!(await searchParams).variante;
  const open = wanted ? await openVariant(authUser.id, "quiz", quizId) : null;
  // Chance déjà utilisée (rechargement après la variante) : retour à la page, pas à la copie d'origine sous « ?lire=1 ».
  if (wanted && !open) redirect(`/child/quiz/${quizId}`);
  if (quiz && open) {
    const variant = stripAnswers({ ...quiz, id: variantId(quizId), title: `${quiz.title} (autres nombres)`, content_json: open.content, max_attempts: 1 });
    return <QuizDetailClient key="variante" quizId={quizId} initialQuiz={variant as unknown as QuizDetail} initialAttemptsHistory={[]} initialAlreadyCompleted={false} />;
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
      initialRecovery={authUser.role === "child" && attemptRow?.passed === false ? await findSimilar(authUser, "quiz", quizId) : undefined}
      initialAlreadyCompleted={alreadyCompleted}
    />
  );
}
