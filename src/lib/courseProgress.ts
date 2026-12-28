import { supabaseAdmin } from "@/lib/supabaseClient";
import type { Json } from "@/types/database";

/** Progression enregistrée d'un élève dans un cours : lue par la page du cours et par le lecteur. */
export async function loadCourseProgress(userId: number, courseId: string) {
  const { data, error } = await supabaseAdmin
    .from("user_course_progress")
    .select("progress_json, chapter_index, status")
    .eq("user_id", userId)
    .eq("course_id", courseId)
    .maybeSingle();
  if (error) throw error;
  return { progress: (data?.progress_json ?? null) as Json | null, chapterIndex: data?.chapter_index ?? null, status: data?.status ?? null };
}
