import { supabaseAdmin } from "@/lib/supabaseClient";

export type GradedKind = "exercise" | "quiz";

export interface GradedRow {
  blockId: string;
  score: number;
  maxScore: number;
  isCorrect: boolean;
}

/**
 * Verdicts de correction gardés côté serveur (table graded_answers). La note d'une tentative est calculée à partir
 * d'eux au moment de l'enregistrer : un navigateur ne peut plus déclarer le score qu'il veut.
 * Un nouveau verdict pour la même question remplace le précédent (la tentative en cours garde le dernier).
 */
export async function recordGrades(userId: number, kind: GradedKind, itemId: string | number, rows: GradedRow[]): Promise<void> {
  if (!rows.length) return;
  const { error } = await supabaseAdmin.from("graded_answers").upsert(
    rows.map((r) => ({ user_id: userId, kind, item_id: String(itemId), block_id: r.blockId, score: r.score, max_score: r.maxScore, is_correct: r.isCorrect, graded_at: new Date().toISOString() })),
    { onConflict: "user_id,kind,item_id,block_id" },
  );
  if (error) console.error("[graded_answers] écriture échouée :", error.message);
}

/**
 * Note de la tentative en cours : somme des verdicts des questions existantes, bornée au barème.
 * `ungraded` : questions non notées (barème 0, voir lib/ungraded.ts), à retirer du barème.
 */
export async function serverScore(
  userId: number,
  kind: GradedKind,
  itemId: string | number,
  validBlockIds: Set<string>,
  maxPoints: number,
  /** Temps limité : seuls les verdicts rendus entre `since` et `until` comptent. */
  window: { since?: Date; until?: Date } = {},
): Promise<{ score: number; ungraded: string[] }> {
  let q = supabaseAdmin.from("graded_answers").select("block_id, score, max_score").eq("user_id", userId).eq("kind", kind).eq("item_id", String(itemId));
  if (window.since) q = q.gte("graded_at", window.since.toISOString());
  if (window.until) q = q.lte("graded_at", window.until.toISOString());
  const { data } = await q;
  let total = 0;
  const ungraded: string[] = [];
  for (const r of data ?? []) {
    if (!validBlockIds.has(String(r.block_id))) continue;
    if (Number(r.max_score) === 0) ungraded.push(String(r.block_id));
    else total += Number(r.score) || 0;
  }
  return { score: Math.min(Math.round(total * 100) / 100, maxPoints), ungraded };
}

/** Fin de tentative : la suivante (« refaire ») repart de zéro. */
export async function clearGrades(userId: number, kind: GradedKind, itemId: string | number): Promise<void> {
  await supabaseAdmin.from("graded_answers").delete().eq("user_id", userId).eq("kind", kind).eq("item_id", String(itemId));
}
