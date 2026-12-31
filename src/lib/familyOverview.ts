import "server-only";
import { one } from "@/lib/relations";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { relativeTime } from "@/lib/relativeTime";
import { getFamilySeats } from "@/lib/access/childSeatsStore";
import { FINISHED_ATTEMPT } from "@/lib/scorePercent";
import { getChildPrefsMany, loadActivityMany, summarize, type ChildPrefs, type StudentSummary } from "@/lib/studentStats";

/** Les enfants d'un parent avec tout ce qu'il faut pour leur fiche : même chargement pour le tableau de bord et « Mes enfants ». */

interface FamilyChild {
  id: number;
  first_name: string | null;
  last_name: string | null;
  grade_level: string | null;
  child_username: string | null;
  avatar: string | null;
  equipped_border: string | null;
  last_active_at: string | null;
}

interface ChildStats {
  exerciseCount: number;
  quizCount: number;
  successRate: number;
  lastActivity: { type: string; title: string; relativeTime: string } | null;
}

export interface FamilyEntry {
  child: FamilyChild;
  stats: ChildStats;
  summary: StudentSummary;
  prefs: ChildPrefs;
  /** Enfant en trop pour la formule : il n'a plus accès. */
  paused: boolean;
}

async function fetchChildStats(childId: number): Promise<ChildStats> {
  const [{ count: totalEx }, { count: totalQuiz }, { count: correctCount }, { count: gradedCount }, { data: lastQuiz }, { data: lastEx }] = await Promise.all([
    supabaseAdmin.from("user_exercise_attempts").select("id", { count: "exact", head: true }).eq("user_id", childId).or(FINISHED_ATTEMPT),
    supabaseAdmin.from("user_quiz_attempts").select("id", { count: "exact", head: true }).eq("user_id", childId).or(FINISHED_ATTEMPT),
    supabaseAdmin.from("user_exercise_attempts").select("id", { count: "exact", head: true }).eq("user_id", childId).or(FINISHED_ATTEMPT).eq("passed", true),
    supabaseAdmin.from("user_exercise_attempts").select("id", { count: "exact", head: true }).eq("user_id", childId).or(FINISHED_ATTEMPT).not("passed", "is", null),
    supabaseAdmin.from("user_quiz_attempts").select("completed_at, quizzes(title)").eq("user_id", childId).or(FINISHED_ATTEMPT).order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    supabaseAdmin.from("user_exercise_attempts").select("attempted_at, exercises(title)").eq("user_id", childId).or(FINISHED_ATTEMPT).order("attempted_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  const successRate = gradedCount ? Math.round(((correctCount || 0) / gradedCount) * 100) : 0;
  const activities: { type: string; title: string; date: string }[] = [];
  if (lastQuiz) activities.push({ type: "Quiz", title: one(lastQuiz.quizzes)?.title || "Quiz", date: lastQuiz.completed_at });
  if (lastEx) activities.push({ type: "Exercice", title: one(lastEx.exercises)?.title || "Exercice", date: lastEx.attempted_at });
  activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    exerciseCount: totalEx || 0,
    quizCount: totalQuiz || 0,
    successRate,
    lastActivity: activities[0] ? { ...activities[0], relativeTime: relativeTime(activities[0].date) } : null,
  };
}

export async function loadFamily(parentId: number): Promise<FamilyEntry[]> {
  const { data } = await supabaseAdmin
    .from("users")
    .select("id, first_name, last_name, grade_level, child_username, avatar, equipped_border, last_active_at")
    .eq("role", "child")
    .eq("parent_id", parentId)
    .order("first_name");
  const children = (data ?? []) as FamilyChild[];
  const ids = children.map((c) => c.id);
  const [stats, activities, prefs, seats] = await Promise.all([
    Promise.all(children.map((c) => fetchChildStats(c.id))),
    loadActivityMany(ids),
    getChildPrefsMany(ids),
    getFamilySeats(parentId),
  ]);
  return children.map((child, i) => {
    const childPrefs = prefs.get(String(child.id))!;
    return { child, stats: stats[i], summary: summarize(activities.get(child.id)!, childPrefs), prefs: childPrefs, paused: !!seats?.blocked.includes(child.id) };
  });
}
