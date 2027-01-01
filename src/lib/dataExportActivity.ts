import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { selectAllPages } from "@/lib/selectAllPages";

type Row = Record<string, unknown>;

// Liste blanche : les copies enregistrées contiennent les réponses attendues (revealed, detail), qui ne sortent pas.
const pick = (row: Row, keys: string[]) => Object.fromEntries(keys.filter((k) => row[k] != null).map((k) => [k, row[k]]));
const title = (row: Row, table: string) => (row[table] as { title?: string } | null)?.title ?? null;

export const exportAttempt = (row: Row, table: "exercises" | "quizzes") => ({
  titre: title(row, table),
  ...pick(row, ["status", "score", "total_points", "score_percent", "passed", "completed_at"]),
  mes_reponses: (row.progress_json as Row | null)?.answers,
  essais: ((row.attempts_history ?? []) as Row[]).map((a) => pick(a, ["completed_at", "score_percent", "training_percent", "passed", "pending", "training", "recovered"])),
});

export const exportCourse = (row: Row) => ({
  titre: title(row, "courses"),
  ...pick(row, ["status", "completed_at"]),
  ...pick((row.progress_json ?? {}) as Row, ["lessonsCompleted", "lessonCount", "timeSpent"]),
});

// Les réponses au support : le texte de l'équipe sans le nom de son auteur (donnée d'un tiers).
export const exportTicket = (row: Row) => ({
  ...pick(row, ["subject", "message", "status", "created_at"]),
  reponses: ((row.ticket_replies ?? []) as Row[]).map((r) => ({ de: r.is_admin ? "équipe Educalcul" : "vous", ...pick(r, ["reply_message", "replied_at"]) })),
});

/** Résultats, progression, forum et support d'un compte (parent ou enfant). */
export async function exportActivity(userId: number, authId: string | null) {
  const all = (table: "user_exercise_attempts" | "user_quiz_attempts" | "user_course_progress" | "forum_posts" | "forum_comments", columns: string, column: "user_id" | "author_id") =>
    selectAllPages<Row>((from, to) => supabaseAdmin.from(table).select(columns).eq(column as never, userId).order("id").range(from, to).returns<Row[]>());
  const [exercises, quizzes, courses, posts, comments, tickets] = await Promise.all([
    all("user_exercise_attempts", "status, score, total_points, score_percent, passed, completed_at, progress_json, attempts_history, exercises(title)", "user_id"),
    all("user_quiz_attempts", "status, score, total_points, score_percent, passed, completed_at, progress_json, attempts_history, quizzes(title)", "user_id"),
    all("user_course_progress", "status, completed_at, progress_json, courses(title)", "user_id"),
    all("forum_posts", "title, content, created_at", "author_id"),
    all("forum_comments", "post_id, content, created_at", "author_id"),
    authId
      ? selectAllPages<Row>((from, to) => supabaseAdmin.from("support_tickets")
          .select("subject, message, status, created_at, ticket_replies(reply_message, is_admin, replied_at)")
          .eq("user_id", authId).order("id").range(from, to).returns<Row[]>())
      : Promise.resolve([] as Row[]),
  ]);
  return {
    exercices: exercises.map((r) => exportAttempt(r, "exercises")),
    quiz: quizzes.map((r) => exportAttempt(r, "quizzes")),
    cours: courses.map(exportCourse),
    forum: { sujets: posts, messages: comments },
    demandes_au_support: tickets.map(exportTicket),
  };
}
