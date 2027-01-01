import { supabaseAdmin } from "@/lib/supabaseClient";
import { parisDay } from "@/lib/parisDate";
import { refundDaily } from "@/lib/access/quota";

/** Une partie de ce jeu a-t-elle déjà été terminée aujourd'hui (heure de Paris) ? Une liste et pas `maybeSingle()` :
 * avec deux lignes, `maybeSingle()` renvoie une erreur et laissait rejouer sans fin. */
export async function alreadyCompletedToday(userId: number, gameType: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("minigame_sessions")
    .select("created_at")
    .eq("user_id", userId)
    .eq("game_type", gameType)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1);
  return !!data?.length && parisDay(data[0].created_at) === parisDay();
}

/** La partie du jour commencée et pas terminée : on la reprend (même tirage), recharger la page n'en redonne pas un autre. */
export async function openSessionToday(userId: number, gameType: string) {
  const { data } = await supabaseAdmin
    .from("minigame_sessions")
    .select("id, content_json, created_at")
    .eq("user_id", userId)
    .eq("game_type", gameType)
    .eq("status", "in_progress")
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.length && parisDay(data[0].created_at) === parisDay() ? data[0] : null;
}

/** Abandon : la partie disparaît et le quota du jour est rendu, sauf si le jeu a déjà été terminé aujourd'hui. */
export async function abandonSession(userId: number, sessionId: string): Promise<void> {
  const { data: session } = await supabaseAdmin
    .from("minigame_sessions")
    .select("game_type, status, created_at")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!session || session.status === "completed") return;
  // Les parties du même jeu fermées en relançant partent aussi, sinon le jeu resterait compté.
  const { data: removed } = await supabaseAdmin
    .from("minigame_sessions")
    .delete()
    .eq("user_id", userId)
    .eq("game_type", session.game_type)
    .neq("status", "completed")
    .gte("created_at", new Date(Date.now() - 2 * 86_400_000).toISOString())
    .select("created_at");
  const today = parisDay();
  if (!removed?.some((r) => parisDay(r.created_at) === today)) return;
  if (!(await alreadyCompletedToday(userId, session.game_type))) await refundDaily("minigame", userId);
}

/** Une seule partie ouverte à la fois : sinon on ouvre deux parties, on lit la correction de la première et on la
 * recopie dans la seconde. */
export async function closeOpenSessions(userId: number, gameType: string): Promise<void> {
  await supabaseAdmin
    .from("minigame_sessions")
    .update({ status: "abandoned" })
    .eq("user_id", userId)
    .eq("game_type", gameType)
    .eq("status", "in_progress");
}
