import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";

const TABLES = {
  exercise: { table: "user_exercise_attempts", column: "exercise_id", blank: {} },
  quiz: { table: "user_quiz_attempts", column: "quiz_id", blank: { time_spent_seconds: 0 } },
} as const;

/**
 * Enregistre la copie en cours. Un essai terminé est figé : sa copie (celle de la correction) n'est plus réécrite par le
 * navigateur ; « Refaire » repasse d'abord la ligne « en cours » (voir api/child/activities).
 */
export async function saveAttemptProgress(kind: keyof typeof TABLES, userId: number, itemId: string, progress: unknown): Promise<void> {
  const { table, column, blank } = TABLES[kind];
  const rows = () => supabaseAdmin.from(table);
  const { data: updated, error } = await rows()
    .update({ progress_json: progress as never })
    .eq("user_id", userId)
    .eq(column, itemId)
    .neq("status", "completed")
    .select("id");
  if (error) throw error;
  if (updated?.length) return;
  // Ligne absente : créée. Ligne terminée : rien (le doublon est ignoré).
  const { error: insertError } = await rows().upsert(
    { user_id: userId, [column]: itemId, progress_json: progress, score: 0, total_points: 0, status: "in_progress", ...blank } as never,
    { onConflict: `user_id,${column}`, ignoreDuplicates: true },
  );
  if (insertError) throw insertError;
}
