import Emblem3D from "@/components/Emblem3D";
import { one } from "@/lib/relations";
import { redirect } from "next/navigation";
import { getContentAccess } from "@/lib/access/content";
import { ArrowLeft } from "lucide-react";
import { getServerUser } from "@/lib/supabase/server";
import { reviewProgress } from "@/lib/reviewProgress";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { stripAnswers, fillEmptyContentJson } from "@/lib/exerciseContent";
import ExerciseReviewClient from "@/components/child/ExerciseReviewClient";
import GlassButton from "@/components/ui/GlassButton";

export default async function ExerciseReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: exerciseId } = await params;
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
        courses (title, subject, level),
        exercise_folders (name, color)
      `)
      .eq("id", exerciseId)
      .maybeSingle(),
    supabaseAdmin
      .from("user_exercise_attempts")
      .select("progress_json, status, attempts_history")
      .eq("user_id", authUser.id)
      .eq("exercise_id", exerciseId)
      .maybeSingle(),
  ]);

  // Une « tentative » peut être créée sans avoir ouvert le contenu (route progress) : la relecture montre tout l'énoncé,
  // elle suit donc les mêmes verrous (brouillon, formule) que la page de départ.
  const hidden = !!exerciseData && authUser.role !== "admin" && (exerciseData.status !== "published" || !(await getContentAccess(authUser.authId)).canExercise(exerciseData));
  const prepared = error || !exerciseData || hidden ? null : stripAnswers(fillEmptyContentJson(exerciseData));
  // Relations « vers un » : objet à l'exécution, annoncées en tableau par le typage de la requête.
  const exercise = prepared && { ...prepared, courses: one(prepared.courses), exercise_folders: one(prepared.exercise_folders) };
  const progress = reviewProgress(attemptRow);

  if (!exercise || !progress) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center p-4">
        <Emblem3D kind="alert" size={88} className="mb-4" />
        <h1 className="text-2xl font-bold text-[var(--greek-blue)] mb-2">
          Aucune correction disponible
        </h1>
        <GlassButton href="/child/exercises/history" variant="ghost" size="sm">
          <ArrowLeft className="w-4 h-4" /> Retour à mes tentatives
        </GlassButton>
      </div>
    );
  }

  return <ExerciseReviewClient exercise={exercise} progress={progress} />;
}
