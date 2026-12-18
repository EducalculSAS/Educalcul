import { supabaseAdmin } from "@/lib/supabaseClient";
import { cronAuthHeader } from "@/lib/cronAuth";

/**
 * Mécanique commune des files de génération auto-entretenues (routes cron) : chaque table a les colonnes
 * id, status (pending / running / failed / done), attempts, last_error et updated_at.
 */
export interface CronQueue {
  /** Nom de la table Supabase. */
  table: string;
  /** Nombre d'essais au-delà duquel un élément reste « failed ». */
  maxAttempts: number;
  /** Au bout de combien de minutes un élément « running » est considéré comme bloqué. */
  staleMinutes: number;
  /** Message enregistré dans last_error pour un élément bloqué remis en file. */
  staleMessage: string;
  /** Étiquette des journaux, ex. « catalogue-advance ». */
  logTag: string;
  /** URL absolue de la route, rappelée en POST pour passer à l'élément suivant. */
  selfUrl: string;
}

/** Statut après un échec : « failed » une fois les essais épuisés, sinon « pending » (nouvel essai). */
function statusAfterFailure(queue: CronQueue, nextAttempts: number): "failed" | "pending" {
  return nextAttempts >= queue.maxAttempts ? "failed" : "pending";
}

/** Remet en attente (ou en échec définitif) les éléments « running » bloqués depuis trop longtemps. */
export async function recoverStale(queue: CronQueue): Promise<void> {
  const cutoff = new Date(Date.now() - queue.staleMinutes * 60 * 1000).toISOString();
  const { data: stale } = await supabaseAdmin
    .from(queue.table)
    .select("id, attempts")
    .eq("status", "running")
    .lt("updated_at", cutoff);

  for (const row of stale || []) {
    const nextAttempts = row.attempts + 1;
    await supabaseAdmin
      .from(queue.table)
      .update({
        status: statusAfterFailure(queue, nextAttempts),
        attempts: nextAttempts,
        last_error: queue.staleMessage,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
  }
}

/** Récupère les éléments bloqués puis prend le prochain élément (pending, ou failed avec essais restants), de façon atomique. */
export async function claimNext(queue: CronQueue) {
  await recoverStale(queue);
  const { data: candidate } = await supabaseAdmin
    .from(queue.table)
    .select("id")
    .or(`status.eq.pending,and(status.eq.failed,attempts.lt.${queue.maxAttempts})`)
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!candidate) return null;

  const { data: claimed } = await supabaseAdmin
    .from(queue.table)
    .update({ status: "running", updated_at: new Date().toISOString() })
    .eq("id", candidate.id)
    .neq("status", "running")
    .select("*")
    .maybeSingle();
  return claimed;
}

/** Auto-relance : rappelle la route elle-même (POST) pour traiter l'élément suivant ; une erreur est seulement journalisée. */
export async function advanceQueue(queue: CronQueue): Promise<void> {
  try {
    await fetch(queue.selfUrl, {
      method: "POST",
      headers: cronAuthHeader(),
    });
  } catch (err) {
    console.error(`[${queue.logTag}] Échec de l'auto-relance:`, err);
  }
}

/** Enregistre l'échec d'un élément : un essai de plus, retour en « pending » ou « failed » selon les essais restants. */
export async function markAttemptFailed(queue: CronQueue, item: { id: number; attempts: number }, err: unknown): Promise<void> {
  const nextAttempts = item.attempts + 1;
  await supabaseAdmin
    .from(queue.table)
    .update({
      status: statusAfterFailure(queue, nextAttempts),
      attempts: nextAttempts,
      last_error: String((err as Error)?.message || err),
      updated_at: new Date().toISOString(),
    })
    .eq("id", item.id);
}
