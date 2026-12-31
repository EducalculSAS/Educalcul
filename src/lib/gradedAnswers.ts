import { supabaseAdmin } from "@/lib/supabaseClient";

export type GradedKind = "exercise" | "quiz";

export interface GradedRow {
  blockId: string;
  score: number;
  maxScore: number;
  isCorrect: boolean;
  /** « Vérifier » d'une réponse libre : une erreur laisse un second essai, la correction n'est pas encore montrée. */
  retry?: boolean;
  /** Rendu par la base : premier essai manqué, noté -1 en attendant le second. */
  provisional?: boolean;
}

/**
 * Verdicts de correction gardés côté serveur (table graded_answers). La note d'une tentative est calculée à partir
 * d'eux : un navigateur ne peut pas déclarer le score qu'il veut. La correction est montrée avec le verdict, seul le
 * premier compte pour chaque question ; restent remplaçables un « non noté » (IA en panne, barème 0) et un premier
 * essai manqué en attente du second. Rend les verdicts en vigueur, par question.
 */
export async function recordFirstGrades(userId: number, kind: GradedKind, itemId: string | number, rows: GradedRow[]): Promise<Map<string, GradedRow>> {
  if (!rows.length) return new Map();
  const table = () => supabaseAdmin.from("graded_answers");
  const item = String(itemId);
  const insert = (list: GradedRow[]) => table().upsert(
    list.map((r) => ({ user_id: userId, kind, item_id: item, block_id: r.blockId, score: r.score, max_score: r.maxScore, is_correct: r.isCorrect, graded_at: new Date().toISOString() })),
    { onConflict: "user_id,kind,item_id,block_id", ignoreDuplicates: true },
  );
  const drop = (list: GradedRow[]) => table().delete().eq("user_id", userId).eq("kind", kind).eq("item_id", item).in("block_id", list.map((r) => r.blockId));

  const noted = rows.filter((r) => r.maxScore > 0);
  if (noted.length) await drop(noted).eq("max_score", 0);

  // Les lignes rendues sont celles réellement écrites : un second « Vérifier » n'en écrit pas, il est donc définitif.
  const misses = noted.filter((r) => r.retry && !r.isCorrect);
  const first = misses.length ? (await insert(misses.map((r) => ({ ...r, score: -1 }))).select("block_id")).data ?? [] : [];
  const waiting = new Set(first.map((r) => String(r.block_id)));

  const final = rows.filter((r) => !waiting.has(r.blockId));
  if (final.length) {
    const scored = final.filter((r) => r.maxScore > 0);
    if (scored.length) await drop(scored).lt("score", 0);
    const { error } = await insert(final);
    if (error) console.error("[graded_answers] écriture échouée :", error.message);
  }

  const { data, error } = await table()
    .select("block_id, score, max_score, is_correct")
    .eq("user_id", userId)
    .eq("kind", kind)
    .eq("item_id", item)
    .in("block_id", rows.map((r) => r.blockId));
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((r) => [String(r.block_id), {
    blockId: String(r.block_id), score: Math.max(0, Number(r.score)), maxScore: Number(r.max_score), isCorrect: r.is_correct, provisional: Number(r.score) < 0,
  }]));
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
    else total += Math.max(0, Number(r.score) || 0);
  }
  return { score: Math.min(Math.round(total * 100) / 100, maxPoints), ungraded };
}

/** Essai terminé et enregistré : l'entraînement suivant repart de zéro (la note, elle, ne change plus : voir attemptNote.ts). */
export async function clearGrades(userId: number, kind: GradedKind, itemId: string | number): Promise<void> {
  await supabaseAdmin.from("graded_answers").delete().eq("user_id", userId).eq("kind", kind).eq("item_id", String(itemId));
}
