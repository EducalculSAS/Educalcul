import { supabaseAdmin } from "@/lib/supabaseClient";

export type LeaderboardPeriod = "week" | "all";

/** Classement agrégé sur minigame_sessions par la fonction SQL
 * minigame_leaderboard (index partiel sur les parties terminées).
 * Entre élèves de la même classe. */
export async function loadLeaderboard(userId: number, gameType: string, period: LeaderboardPeriod) {
  const since = period === "week" ? new Date(Date.now() - 7 * 86_400_000).toISOString() : null;

  const { data: me_row } = await supabaseAdmin
    .from("users")
    .select("id, grade_level")
    .eq("id", userId)
    .maybeSingle();
  if (!me_row) return null;

  const peerLevels = [me_row.grade_level].filter(Boolean) as string[];

  // Agrégat fait par la base (voir la fonction SQL minigame_leaderboard) :
  // avant, toutes les parties étaient téléchargées puis additionnées ici —
  // plafonnées à 1000 lignes, donc un classement faux dès qu'il y a du monde.
  const { data: rows, error } = await supabaseAdmin.rpc("minigame_leaderboard", {
    p_game_type: gameType,
    p_grade_levels: peerLevels,
    p_since: since,
    p_me: me_row.id,
    p_limit: 20,
  });
  if (error) throw error;

  const all = (rows ?? []) as { user_id: number; total: number; best_duration: number | null; total_duration: number | null; rank: number }[];
  const ranked = all.filter((r) => Number(r.rank) <= 20);
  const mine = all.find((r) => r.user_id === me_row.id);

  const userIds = ranked.map((r) => r.user_id);
  const { data: users } = userIds.length
    ? await supabaseAdmin
        .from("users")
        .select("id, first_name, avatar, equipped_border, name_color")
        .in("id", userIds)
    : { data: [] };
  const usersById = new Map((users || []).map((u) => [u.id, u]));

  const leaderboard = ranked.map((r) => {
    const u = usersById.get(r.user_id);
    return {
      rank: Number(r.rank),
      userId: r.user_id,
      firstName: u?.first_name || "?",
      avatar: u?.avatar || null,
      equippedBorder: u?.equipped_border || null,
      nameColor: u?.name_color || null,
      total: Number(r.total),
      bestDurationSeconds: r.best_duration ?? null,
      totalDurationSeconds: r.total_duration != null ? Number(r.total_duration) : null,
      isMe: r.user_id === me_row.id,
    };
  });

  const myTotal = mine ? Number(mine.total) : 0;
  const myRank = mine ? Number(mine.rank) : null;

  return { gameType, period, leaderboard, me: { total: myTotal, rank: myRank } };
}

export type Leaderboard = NonNullable<Awaited<ReturnType<typeof loadLeaderboard>>>;
