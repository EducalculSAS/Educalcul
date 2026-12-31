import { one } from "@/lib/relations";
import { selectAllPages } from "@/lib/selectAllPages";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { countPayingSubscribers } from "@/lib/adminSubscribers";

type CountQuery = ReturnType<ReturnType<typeof supabaseAdmin.from>["select"]>;

async function safeCount(table: string, filter?: (q: CountQuery) => CountQuery): Promise<number> {
  let q: CountQuery = supabaseAdmin.from(table).select("id", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count, error } = await q;
  // Un échec affiché « 0 » ressemblerait à un vrai chiffre.
  if (error) throw new Error(`Rapports : lecture de ${table} impossible (${error.message})`);
  return count ?? 0;
}

export async function fetchAdminReports() {
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const eightWeeksAgo = new Date(now.getTime() - 56 * 24 * 60 * 60 * 1000);

  // ── Counts ──────────────────────────────────────────────────────────────
  const [
    totalUsers, totalParents, totalChildren,
    newToday, newThisWeek,
    totalCourses, totalExercises, totalQuizzes,
    activeSubs, forumPosts, forumComments,
    exerciseAttempts, courseProgress,
    parrainageCodes, parrainageUses,
  ] = await Promise.all([
    safeCount("users"),
    safeCount("users", q => q.eq("role", "parent")),
    safeCount("users", q => q.eq("role", "child")),
    safeCount("users", q => q.gte("created_at", todayStart.toISOString())),
    safeCount("users", q => q.gte("created_at", sevenDaysAgo.toISOString())),
    safeCount("courses", q => q.eq("status", "published")),
    safeCount("exercises", q => q.eq("status", "published")),
    safeCount("quizzes", q => q.eq("status", "published")),
    countPayingSubscribers(),
    safeCount("forum_posts"),
    safeCount("forum_comments"),
    safeCount("user_exercise_attempts"),
    safeCount("user_course_progress"),
    safeCount("referral_codes", q => q.not("owner_user_id", "is", null).eq("is_active", true)),
    selectAllPages<{ current_uses: number | null }>((from, to) =>
      supabaseAdmin.from("referral_codes").select("current_uses").order("id").range(from, to),
    ).then((rows) => rows.reduce((a, c) => a + (c.current_uses || 0), 0)),
  ]);

  // ── Trafic / performance ────────────────────────────────────────────────
  const fiveMinAgo  = new Date(now.getTime() - 5  * 60 * 1000);
  const oneDayAgo   = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const [
    onlineNow, active24h, active7d, active30d,
    usersWithGps, bannedUsers,
  ] = await Promise.all([
    safeCount("users", q => q.gte("last_active_at", fiveMinAgo.toISOString())),
    safeCount("users", q => q.gte("last_active_at", oneDayAgo.toISOString())),
    safeCount("users", q => q.gte("last_active_at", sevenDaysAgo.toISOString())),
    safeCount("users", q => q.gte("last_active_at", thirtyDaysAgo.toISOString())),
    safeCount("users", q => q.not("latitude", "is", null)),
    safeCount("users", q => q.eq("status", "inactive")),
  ]);

  // Top pays + score moyen des quiz : agrégés par la base (fonction SQL
  // admin_report_stats) — avant, lignes brutes plafonnées à 1000 et moyenne
  // calculée sur 200 tentatives prises au hasard.
  let topCountries: { country: string; count: number }[] = [];
  let avgQuizScore: number | null = null;
  try {
    const { data: agg } = await supabaseAdmin.rpc("admin_report_stats");
    const stats = (agg ?? {}) as { top_countries?: { country: string; count: number }[]; avg_quiz_score?: number | null };
    topCountries = stats.top_countries ?? [];
    avgQuizScore = stats.avg_quiz_score != null ? Number(stats.avg_quiz_score) : null;
  } catch {}

  // ── Registrations by week (last 8 weeks) ────────────────────────────────
  // Paginé : au lancement, plus de 1000 inscriptions en 8 semaines.
  const recentUsers = await selectAllPages<{ created_at: string }>((from, to) =>
    supabaseAdmin
      .from("users")
      .select("created_at")
      .gte("created_at", eightWeeksAgo.toISOString())
      .order("id")
      .range(from, to),
  );

  const weekCounts: Record<string, number> = {};
  for (let i = 7; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * 7);
    const key = d.toISOString().split("T")[0];
    weekCounts[key] = 0;
  }
  (recentUsers || []).forEach(u => {
    const d = new Date(u.created_at);
    for (let i = 7; i >= 0; i--) {
      const bucketDate = new Date(now);
      bucketDate.setDate(bucketDate.getDate() - i * 7);
      const nextBucket = new Date(now);
      nextBucket.setDate(nextBucket.getDate() - (i - 1) * 7);
      if (d >= bucketDate && (i === 0 || d < nextBucket)) {
        weekCounts[bucketDate.toISOString().split("T")[0]]++;
        break;
      }
    }
  });

  const registrationsChart = Object.entries(weekCounts).map(([date, count]) => ({ date, count }));

  // ── Recent activity (multi-source) ───────────────────────────────────────
  const [{ data: recentRegistrations }, { data: recentPosts }, { data: recentAttempts }, { data: recentReports }] = await Promise.all([
    supabaseAdmin.from("users").select("first_name, last_name, role, created_at").order("created_at", { ascending: false }).limit(4),
    supabaseAdmin.from("forum_posts").select("title, created_at, author:users!author_id(first_name, last_name)").order("created_at", { ascending: false }).limit(3),
    supabaseAdmin.from("user_exercise_attempts").select("created_at, users(first_name, last_name)").order("created_at", { ascending: false }).limit(3),
    supabaseAdmin.from("forum_reports").select("post_id, comment_id, reason, created_at, reporter:users!reporter_id(first_name, last_name), reported:users!reported_user_id(first_name, last_name)").eq("status", "pending").order("created_at", { ascending: false }).limit(4),
  ]);

  const activity = [
    ...(recentRegistrations || []).map(u => ({
      type: "inscription",
      icon: "user",
      description: `${u.first_name || "Utilisateur"} ${u.last_name || ""} s'est inscrit(e) en tant que ${u.role === "parent" ? "parent" : "élève"}`,
      timestamp: u.created_at,
    })),
    ...(recentPosts || []).map((p) => ({
      type: "forum",
      icon: "message",
      description: `${one(p.author)?.first_name || "Quelqu'un"} a posté "${p.title}"`,
      timestamp: p.created_at,
    })),
    ...(recentAttempts || []).map((a) => ({
      type: "exercice",
      icon: "exercise",
      description: `${one(a.users)?.first_name || "Un élève"} a fait un exercice`,
      timestamp: a.created_at,
    })),
    ...(recentReports || []).map((r) => {
      const target = r.post_id ? "un sujet" : r.comment_id ? "un commentaire" : `le profil de ${one(r.reported)?.first_name || "?"}`;
      return {
        type: "signalement",
        icon: "flag",
        description: `${one(r.reporter)?.first_name || "Quelqu'un"} a signalé ${target}`,
        timestamp: r.created_at,
      };
    }),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 8);

  return {
    stats: {
      total_users: totalUsers,
      total_parents: totalParents,
      total_children: totalChildren,
      new_today: newToday,
      new_this_week: newThisWeek,
      total_courses: totalCourses,
      total_exercises: totalExercises,
      total_quizzes: totalQuizzes,
      active_subs: activeSubs,
      forum_posts: forumPosts,
      forum_comments: forumComments,
      exercise_attempts: exerciseAttempts,
      course_progress: courseProgress,
      avg_quiz_score: avgQuizScore,
      parrainage_codes: parrainageCodes,
      parrainage_uses: parrainageUses,
      online_now: onlineNow,
      active_24h: active24h,
      active_7d: active7d,
      active_30d: active30d,
      users_with_gps: usersWithGps,
      banned_users: bannedUsers,
    },
    charts: { registrations: registrationsChart },
    recent_activity: activity,
    top_countries: topCountries,
  };
}
