import { parseList } from "@/lib/validate";
import { getContentAccess } from "@/lib/access/content";
import { attemptSummarySchema } from "@/lib/schemas";
import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { stripAnswers, fillEmptyContentJson } from "@/lib/exerciseContent";
import { findSimilar, openVariant } from "@/lib/recoveryStore";
import { variantId } from "@/lib/variants";
import { childMayOpen } from "@/lib/levelAccess";
import ExerciseDetailClient, { type ExerciseDetail } from "@/components/child/ExerciseDetailClient";
import type { AttemptSummary } from "@/types/attempts";

export default async function ExerciseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pid?: string; variante?: string }>;
}) {
  const { id: exerciseId } = await params;

  // Le mode preview (ouvert depuis l'admin, contenu pas encore enregistré) —
  // transmis via une ligne content_previews temporaire, jamais via
  // localStorage. Réservé aux admins connectés.
  if (exerciseId === "preview") {
    const { pid } = await searchParams;
    const admin = await getServerUser();
    if (!admin || admin.role !== "admin") redirect("/auth/connexion");
    if (!pid) {
      return (
        <ExerciseDetailClient
          exerciseId={exerciseId}
          initialExercise={null}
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
      .eq("type", "exercise")
      .maybeSingle();

    return (
      <ExerciseDetailClient
        exerciseId={exerciseId}
        initialExercise={(preview?.payload as ExerciseDetail | null) || null}
        initialAttemptsHistory={[]}
        initialAlreadyCompleted={false}
      />
    );
  }

  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");

  const [{ data: exerciseData, error }, { data: attemptRow }] = await Promise.all([
    supabaseAdmin
      .from("exercises")
      .select(`
        id, title, description, question,
        difficulty_level, type, level, status,
        folder_id, course_id, category, content_json,
        points_reward, max_attempts, time_limit, time_limit_minutes, min_score_percent,
        estimated_time, grading_type,
        courses (title, subject, level, thumbnail_url),
        exercise_folders (name, color)
      `)
      .eq("id", exerciseId)
      .maybeSingle(),
    supabaseAdmin
      .from("user_exercise_attempts")
      .select("status, attempts_history, passed")
      .eq("user_id", authUser.id)
      .eq("exercise_id", exerciseId)
      .maybeSingle(),
  ]);

  const exercise = error || !exerciseData ? null : stripAnswers(fillEmptyContentJson(exerciseData));

  // Un brouillon n'existe pas pour un élève : le catalogue ne le montre pas, et l'adresse directe non plus.
  if (exercise && authUser.role !== "admin" && exercise.status !== "published") redirect("/child/exercises");
  // Niveau de l'élève (comme le catalogue) et formule : rien n'est affiché avant leurs réponses.
  if (exercise) {
    const [levelOk, access] = await Promise.all([
      childMayOpen(authUser, { kind: "exercise", id: exerciseId, level: exercise.level, folder_id: exercise.folder_id }, "exercise_folders"),
      getContentAccess(authUser.authId),
    ]);
    if (!levelOk || !access.canExercise(exercise)) redirect("/child/exercises");
  }

  // « Rattraper » : le même contenu avec d'autres nombres, dans le lecteur habituel, en un seul essai.
  const wanted = !!exercise && authUser.role === "child" && !!(await searchParams).variante;
  const open = wanted ? await openVariant(authUser.id, "exercise", exerciseId) : null;
  // Chance déjà utilisée (rechargement après la variante) : retour à la page, pas à la copie d'origine sous « ?lire=1 ».
  if (wanted && !open) redirect(`/child/exercises/${exerciseId}`);
  if (exercise && open) {
    const variant = stripAnswers({ ...exercise, id: variantId(exerciseId), title: `${exercise.title} (autres nombres)`, content_json: open.content, max_attempts: 1 });
    return <ExerciseDetailClient key="variante" exerciseId={exerciseId} initialExercise={variant as unknown as ExerciseDetail} initialAttemptsHistory={[]} initialAlreadyCompleted={false} />;
  }

  let attemptsHistory: AttemptSummary[] = [];
  let alreadyCompleted = false;
  if (exercise) {
    attemptsHistory = parseList(attemptSummarySchema, attemptRow?.attempts_history, "attempts_history");
    alreadyCompleted = attemptRow?.status === "completed";
  }

  return (
    <ExerciseDetailClient
      exerciseId={exerciseId}
      initialExercise={exercise as ExerciseDetail | null}
      initialAttemptsHistory={attemptsHistory}
      initialRecovery={authUser.role === "child" && attemptRow?.passed === false ? await findSimilar(authUser, "exercise", exerciseId) : undefined}
      initialAlreadyCompleted={alreadyCompleted}
    />
  );
}
