import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getContentAccess } from "@/lib/access/content";
import { canTryVariant, pointsByBlock, variantId } from "@/lib/variants";
import { makeVariant } from "@/lib/variant";
import { serverScore, clearGrades } from "@/lib/gradedAnswers";
import { attemptNotice } from "@/lib/attemptNote";
import { passThreshold } from "@/lib/scorePercent";
import type { AttemptSummary } from "@/types/attempts";
import { pickRecovered, pickSimilar, type RecoveryItem, type RecoveryOffer } from "@/lib/recovery";

const KINDS = {
  exercise: { items: "exercises", attempts: "user_exercise_attempts", column: "exercise_id", path: "/child/exercises", fields: "id, title, course_id, difficulty_level, display_order, category, grading_type" },
  quiz: { items: "quizzes", attempts: "user_quiz_attempts", column: "quiz_id", path: "/child/quiz", fields: "id, title, course_id, difficulty_level, display_order" },
} as const;
export type RecoveryKind = keyof typeof KINDS;

const loadItem = async (kind: RecoveryKind, id: string) =>
  (await supabaseAdmin.from(KINDS[kind].items).select(KINDS[kind].fields).eq("id", id).maybeSingle<RecoveryItem>()).data;

/** Ce qu'on propose à un élève qui a raté `itemId`. */
export async function findSimilar(user: { id: number; authId: string }, kind: RecoveryKind, itemId: string): Promise<RecoveryOffer> {
  const { items, attempts, column, path, fields } = KINDS[kind];
  const [failed, variant] = await Promise.all([loadItem(kind, itemId), openVariant(user.id, kind, itemId)]);
  // Le même avec d'autres nombres d'abord ; un autre contenu du cours seulement sans variante à tenter.
  if (failed && variant) return { title: failed.title, href: `${path}/${itemId}?variante=1`, variant: true };
  if (!failed?.course_id) return { title: null, href: "/child/cours" };
  const none = { title: null, href: `/child/cours/${failed.course_id}` };
  const { data } = await supabaseAdmin.from(items).select(fields).eq("course_id", failed.course_id).eq("status", "published").returns<RecoveryItem[]>();
  if (!data?.length) return none;
  const [{ data: rows }, access] = await Promise.all([
    supabaseAdmin.from(attempts).select(`${column}, status, attempts_history`).eq("user_id", user.id).in(column, data.map((c) => String(c.id)))
      .returns<Record<string, unknown>[]>(),
    getContentAccess(user.authId),
  ]);
  const done = new Set((rows ?? []).filter((r) => r.status === "completed" || (r.attempts_history as unknown[] | null)?.length).map((r) => String(r[column])));
  const open = data.filter((c) => (kind === "exercise" ? access.canExercise(c) : access.canQuiz(c)));
  const next = pickSimilar(failed, open, done);
  return next ? { title: next.title, href: `${path}/${next.id}?rattrape=${itemId}` } : none;
}

/** Après une réussite au premier essai noté : passe un raté similaire en « réussi » (la note reste). Rend son titre. */
export async function recoverFailed(userId: number, kind: RecoveryKind, passedId: string, wanted?: string | null): Promise<string | null> {
  const { items, attempts, column, fields } = KINDS[kind];
  const passed = await loadItem(kind, passedId);
  if (!passed?.course_id) return null;
  const { data: rows } = await supabaseAdmin.from(attempts).select(`${column}, attempts_history`).eq("user_id", userId).eq("passed", false).not("score_percent", "is", null)
    .order("completed_at", { ascending: false }).returns<Record<string, unknown>[]>();
  if (!rows?.length) return null;
  const { data: found } = await supabaseAdmin.from(items).select(fields).in("id", rows.map((r) => String(r[column]))).eq("course_id", passed.course_id)
    .returns<RecoveryItem[]>();
  const byId = new Map((found ?? []).map((f) => [String(f.id), f]));
  const target = pickRecovered(passed, rows.flatMap((r) => byId.get(String(r[column])) ?? []), wanted);
  if (!target) return null;
  const history = [...((rows.find((r) => String(r[column]) === String(target.id))?.attempts_history as object[] | null) ?? [])];
  if (history.length) history[history.length - 1] = { ...history[history.length - 1], recovered: true };
  const { error } = await supabaseAdmin.from(attempts).update({ passed: true, attempts_history: history as never }).eq("user_id", userId).eq(column, String(target.id));
  if (error) throw error;
  return target.title;
}

/**
 * La variante (mêmes questions, autres nombres) que cet élève peut tenter pour ce raté, avec l'essai enregistré ;
 * sinon rien. Recalculée à chaque appel : la graine (élève et contenu) la redonne à l'identique pour la correction.
 */
export async function openVariant(userId: number, kind: RecoveryKind, itemId: string) {
  const attempts = kind === "exercise"
    ? supabaseAdmin.from("user_exercise_attempts").select("passed, attempts_history").eq("user_id", userId).eq("exercise_id", itemId)
    : supabaseAdmin.from("user_quiz_attempts").select("passed, attempts_history").eq("user_id", userId).eq("quiz_id", itemId);
  const { data: row } = await attempts.maybeSingle();
  if (!row || !canTryVariant(row)) return null;
  const { data: item } = kind === "exercise"
    ? await supabaseAdmin.from("exercises").select("content_json, min_score_percent, grading_type").eq("id", itemId).maybeSingle()
    : await supabaseAdmin.from("quizzes").select("content_json, min_score_percent").eq("id", itemId).maybeSingle();
  if (!item || (item as { grading_type?: string | null }).grading_type === "manual") return null;
  const variant = makeVariant(kind, item.content_json, `${userId}:${kind}:${itemId}`);
  if (!variant) return null;
  return { content: variant.content, history: (row.attempts_history ?? []) as unknown as AttemptSummary[], minScore: item.min_score_percent };
}

/**
 * Fin de la variante : notée d'après les verdicts du serveur, ajoutée à l'historique comme entraînement (la note ne
 * change pas) ; réussie, le contenu d'origine passe en « réussi ». La copie de la correction d'origine est gardée.
 */
export async function finishVariant(userId: number, kind: RecoveryKind, itemId: string) {
  const open = await openVariant(userId, kind, itemId);
  if (!open) return null;
  const key = variantId(itemId);
  const { points, max } = pointsByBlock(kind, open.content);
  const { score, ungraded } = await serverScore(userId, kind, key, new Set(points.keys()), max);
  const total = ungraded.reduce((sum, id) => sum - (points.get(id) ?? 0), max);
  // Rien de corrigé (IA en panne) : la chance reste entière.
  if (total <= 0) {
    await clearGrades(userId, kind, key);
    return { attempt: undefined, passed: false, notice: "Cet essai n'a pas pu être noté." };
  }
  const percent = Math.round((Math.min(score, total) / total) * 100);
  const passed = percent >= passThreshold(open.minScore);
  const attempt = {
    score_percent: null, passed: null, training: true, training_percent: percent, variant: true,
    ...(passed ? { recovered: true } : {}), completed_at: new Date().toISOString(),
  };
  const history = [...open.history, attempt];
  const values = { attempts_history: history as never, ...(passed ? { passed: true } : {}) };
  const { error } = kind === "exercise"
    ? await supabaseAdmin.from("user_exercise_attempts").update(values).eq("user_id", userId).eq("exercise_id", itemId)
    : await supabaseAdmin.from("user_quiz_attempts").update(values).eq("user_id", userId).eq("quiz_id", itemId);
  if (error) throw error;
  await clearGrades(userId, kind, key);
  return { attempt: attempt as AttemptSummary, passed, notice: attemptNotice(history) };
}
