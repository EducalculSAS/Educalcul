import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { selectAllPages } from "@/lib/selectAllPages";
import { addDays, parisDay } from "@/lib/parisDate";

export interface AdminMinigamesToday {
  /** Parties lancées aujourd'hui, par jeu. */
  plays: Record<string, number>;
  /** Parties terminées aujourd'hui, par jeu. */
  completed: Record<string, number>;
  players: number;
  /** Les 7 derniers jours, du plus ancien à aujourd'hui. */
  last7: { day: string; plays: number }[];
}

/** Fréquentation du jour et des 7 derniers jours : la vue d'ensemble de l'admin des mini-jeux. */
export async function loadAdminMinigamesToday(): Promise<AdminMinigamesToday> {
  const day = parisDay();
  const days = Array.from({ length: 7 }, (_, i) => addDays(day, i - 6));

  const recent = await selectAllPages<{ game_type: string; status: string; user_id: number; created_at: string }>((from, to) =>
    supabaseAdmin.from("minigame_sessions").select("game_type, status, user_id, created_at").gte("created_at", `${addDays(days[0], -1)}T00:00:00.000Z`).order("id").range(from, to),
  );

  const today: AdminMinigamesToday = { plays: {}, completed: {}, players: 0, last7: [] };
  const players = new Set<number>();
  const byDay = new Map<string, number>();
  for (const r of recent) {
    const d = parisDay(r.created_at);
    byDay.set(d, (byDay.get(d) || 0) + 1);
    if (d !== day) continue;
    players.add(r.user_id);
    today.plays[r.game_type] = (today.plays[r.game_type] || 0) + 1;
    if (r.status === "completed") today.completed[r.game_type] = (today.completed[r.game_type] || 0) + 1;
  }
  today.players = players.size;
  today.last7 = days.map((d) => ({ day: d, plays: byDay.get(d) || 0 }));
  return today;
}
