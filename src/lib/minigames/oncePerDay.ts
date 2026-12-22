import { supabaseAdmin } from "@/lib/supabaseClient";

const startOfToday = () => `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;

/** Une partie de ce jeu a-t-elle déjà été terminée aujourd'hui ? `limit(1)` et pas `maybeSingle()` : avec deux lignes,
 * `maybeSingle()` renvoie une erreur et laissait rejouer sans fin. */
export async function alreadyCompletedToday(userId: number, gameType: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("minigame_sessions")
    .select("id")
    .eq("user_id", userId)
    .eq("game_type", gameType)
    .eq("status", "completed")
    .gte("created_at", startOfToday())
    .limit(1);
  return (data?.length ?? 0) > 0;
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
