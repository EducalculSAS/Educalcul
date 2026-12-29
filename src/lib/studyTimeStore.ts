import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { selectAllPages } from "@/lib/selectAllPages";
import type { StudyKind, StudyRow } from "@/lib/studyTime";

/** Lignes d'un ou plusieurs élèves. `null` si la table n'est pas lisible (migration pas encore appliquée). */
export async function loadStudyRows(childIds: number[], sinceDay?: string): Promise<(StudyRow & { userId: number })[] | null> {
  try {
    const rows = await selectAllPages<{ user_id: number; day: string; kind: string; item_id: number; seconds: number }>((from, to) => {
      let q = supabaseAdmin.from("study_time").select("user_id, day, kind, item_id, seconds").in("user_id", childIds);
      if (sinceDay) q = q.gte("day", sinceDay);
      return q.order("user_id").order("day").order("kind").order("item_id").range(from, to);
    });
    return rows.map((r) => ({ userId: r.user_id, day: r.day, kind: r.kind as StudyKind, itemId: r.item_id, seconds: r.seconds }));
  } catch {
    return null;
  }
}

/** Titres des contenus cités, par clé `kind:id`. */
export async function loadStudyTitles(rows: StudyRow[]): Promise<Record<string, string>> {
  const tables = { course: "courses", exercise: "exercises", quiz: "quizzes" } as const;
  const titles: Record<string, string> = {};
  await Promise.all((Object.keys(tables) as StudyKind[]).map(async (kind) => {
    const ids = [...new Set(rows.filter((r) => r.kind === kind).map((r) => r.itemId))];
    if (!ids.length) return;
    const { data } = await supabaseAdmin.from(tables[kind]).select("id, title").in("id", ids);
    for (const item of data ?? []) titles[`${kind}:${item.id}`] = item.title;
  }));
  return titles;
}
