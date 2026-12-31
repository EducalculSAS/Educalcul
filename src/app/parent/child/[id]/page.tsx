import { averagePercent, FINISHED_ATTEMPT } from "@/lib/scorePercent";
import { redirect } from "next/navigation";
import { getLevelLabel } from "@/lib/constants";
import { one } from "@/lib/relations";
import AvatarWithBorder from "@/components/AvatarWithBorder";
import Emblem3D from "@/components/Emblem3D";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getRules } from "@/lib/access/account";
import ChildReportTabs from "@/components/parent/ChildReportTabs";
import PageHero from "@/components/PageHero";
import ChildControls from "@/components/parent/ChildControls";
import ChildStudyTime from "@/components/parent/ChildStudyTime";
import { loadStudyRows, loadStudyTitles } from "@/lib/studyTimeStore";
import { getChildPrefs, loadActivity, parisDay, summarize } from "@/lib/studentStats";

interface ActivityItem {
  id: string;
  type: "Quiz" | "Exercice" | "Cours" | "Mini-jeu";
  title: string;
  date: string;
  score?: string;
  status?: "success" | "failure" | "completed";
}

const MINIGAME_LABEL: Record<string, string> = {
  mathador: "Mathador",
  calcul_mental: "Calcul mental",
  enigmes: "Énigmes",
  suites: "Suites",
  langues: "Maths en langues",
};

export default async function ChildReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: childId } = await params;
  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");
  if (authUser.role !== "parent") redirect("/dashboard");

  // Même règle que le contrôle serveur de /api/parent/child-analysis : la formule doit inclure les rapports détaillés.
  const [rules, { data: child }] = await Promise.all([
    getRules(authUser.authId),
    supabaseAdmin
      .from("users")
      .select("id, first_name, last_name, grade_level, child_username, avatar, equipped_border, parent_id")
      .eq("id", childId)
      .maybeSingle(),
  ]);
  const hasSub = rules.reports;

  // La parenté est vérifiée avant de lire quoi que ce soit sur l'enfant.
  if (!child || child.parent_id !== authUser.id) redirect("/parent/children");

  // Les listes de l'historique sont bornées ; les chiffres des cartes, eux, comptent tout.
  const countRows = (table: "user_exercise_attempts" | "user_quiz_attempts" | "user_course_progress" | "minigame_sessions") =>
    supabaseAdmin.from(table).select("id", { count: "exact", head: true }).eq("user_id", childId);

  const [prefs, activity, { data: quizzes }, { data: exercises }, { data: courseProgress }, { data: minigameSessions }, studyRows, counts, { data: quizScores }] = await Promise.all([
    getChildPrefs(Number(childId)),
    loadActivity(Number(childId)),
    supabaseAdmin.from("user_quiz_attempts").select("id, completed_at, score, total_points, score_percent, passed, quizzes(title)").eq("user_id", childId).or(FINISHED_ATTEMPT).order("completed_at", { ascending: false }).limit(30),
    supabaseAdmin.from("user_exercise_attempts").select("id, attempted_at, passed, exercises(title, difficulty_level, subject)").eq("user_id", childId).or(FINISHED_ATTEMPT).order("attempted_at", { ascending: false }).limit(30),
    supabaseAdmin.from("user_course_progress").select("id, created_at, course_id, courses(title, subject)").eq("user_id", childId).order("created_at", { ascending: false }).limit(20),
    supabaseAdmin.from("minigame_sessions").select("id, game_type, score, max_score, completed_at").eq("user_id", childId).eq("status", "completed").order("completed_at", { ascending: false }).limit(30),
    loadStudyRows([Number(childId)]),
    Promise.all([
      countRows("user_exercise_attempts").or(FINISHED_ATTEMPT),
      countRows("user_exercise_attempts").not("passed", "is", null),
      countRows("user_exercise_attempts").eq("passed", true),
      countRows("user_quiz_attempts").or(FINISHED_ATTEMPT),
      countRows("minigame_sessions").eq("status", "completed"),
      countRows("user_course_progress"),
    ]),
    supabaseAdmin.from("user_quiz_attempts").select("score_percent").eq("user_id", childId).not("score_percent", "is", null).limit(1000),
  ]);
  const [exercisesDone, exercisesGraded, exercisesPassed, quizzesTaken, minigamesPlayed, coursesSeen] = counts.map((c) => c.count ?? 0);
  const studyTitles = await loadStudyTitles(studyRows ?? []);
  const summary = summarize(activity, prefs);

  const allActivities: ActivityItem[] = [];
  const outcome = (passed: boolean | null) => (passed === null ? "completed" : passed ? "success" : "failure");

  (quizzes || []).forEach((q) => {
    allActivities.push({ id: q.id, type: "Quiz", title: one(q.quizzes)?.title || "Quiz", date: q.completed_at, score: q.passed === null ? undefined : `${q.score}/${q.total_points}`, status: outcome(q.passed) });
  });

  const subjectMap: Record<string, { correct: number; total: number }> = {};
  (exercises || []).forEach((e) => {
    allActivities.push({ id: e.id, type: "Exercice", title: one(e.exercises)?.title || "Exercice", date: e.attempted_at, score: e.passed === null ? undefined : e.passed ? "Correct" : "Incorrect", status: outcome(e.passed) });
    const subj = one(e.exercises)?.subject || "Mathématiques";
    if (!subjectMap[subj]) subjectMap[subj] = { correct: 0, total: 0 };
    if (e.passed === null) return;
    subjectMap[subj].total++;
    if (e.passed) subjectMap[subj].correct++;
  });

  (courseProgress || []).forEach((c) => {
    allActivities.push({ id: c.id, type: "Cours", title: one(c.courses)?.title || "Cours", date: c.created_at, status: "completed" });
    const subj = one(c.courses)?.subject || "Mathématiques";
    if (!subjectMap[subj]) subjectMap[subj] = { correct: 0, total: 0 };
  });

  (minigameSessions || []).forEach((m) => {
    const pct = m.max_score > 0 ? (m.score / m.max_score) * 100 : 0;
    allActivities.push({
      id: m.id, type: "Mini-jeu", title: MINIGAME_LABEL[m.game_type] || m.game_type, date: m.completed_at,
      score: m.max_score != null ? `${m.score}/${m.max_score}` : undefined,
      status: m.max_score > 0 ? (pct >= 50 ? "success" : "failure") : "completed",
    });
  });

  allActivities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const stats = {
    avgScore: averagePercent(quizScores ?? []) ?? 0,
    totalActivities: exercisesDone + quizzesTaken + coursesSeen + minigamesPlayed,
    quizzesTaken,
    exercisesDone,
    exercisesPassed,
    successRate: exercisesGraded ? Math.round((exercisesPassed / exercisesGraded) * 100) : null,
    minigamesPlayed,
  };

  const subjectStats = Object.entries(subjectMap).map(([subject, v]) => ({ subject, ...v })).sort((a, b) => b.total - a.total);


  return (
    <div className="min-h-screen bg-[var(--greek-cream)] pb-12">
      <PageHero
        back={{ href: "/parent/children", label: "Mes enfants" }}
        title={
          <>
            <span className="rounded-[30%] bg-white p-0.5 shadow-lg shrink-0">
              <AvatarWithBorder avatar={child.avatar} equippedBorder={child.equipped_border} name={child.first_name} size="lg" label="" />
            </span>
            <span className="min-w-0 break-words">{child.first_name} {child.last_name}</span>
          </>
        }
        subtitle={
          <span className="flex items-center gap-3">
            <span className="bg-[var(--greek-gold)] text-[var(--greek-blue)] text-xs font-bold px-3 py-1 rounded-full">{child.grade_level ? getLevelLabel(child.grade_level) : "Classe non choisie"}</span>
            {child.child_username && <span className="text-sm">@{child.child_username}</span>}
          </span>
        }
      />

      <div className="container mx-auto max-w-6xl px-4">
        {/* Stats cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          {([
            { label: "Exercices", value: stats.exercisesDone, emblem: "pencil" },
            { label: "Réussite aux exercices", value: stats.successRate === null ? "—" : `${stats.successRate} %`, emblem: "check" },
            { label: "Quiz", value: stats.quizzesTaken, emblem: "quiz" },
            { label: "Score moyen aux quiz", value: stats.quizzesTaken > 0 ? `${stats.avgScore} %` : "—", emblem: "target" },
            { label: "Mini-jeux", value: stats.minigamesPlayed, emblem: "gamepad" },
          ] as const).map((s) => (
            <div key={s.label} className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-4 max-md:last:col-span-2">
              <div className="flex items-center justify-between gap-2 mb-1">
                <Emblem3D kind={s.emblem} size={32} float={false} />
                <span className="text-2xl font-bold text-[var(--greek-blue)] tabular-nums">{s.value}</span>
              </div>
              <p className="text-xs text-gray-500 font-semibold">{s.label}</p>
            </div>
          ))}
        </div>

        <ChildControls
          childId={child.id}
          childName={child.first_name || "votre enfant"}
          initialPrefs={prefs}
          summary={{ today: summary.today, dailyGoal: summary.dailyGoal, streak: summary.streak, weekTotal: summary.weekTotal, weeklyTarget: summary.weeklyTarget, daysSinceActive: summary.daysSinceActive }}
        />

        {studyRows && <ChildStudyTime rows={studyRows} titles={studyTitles} today={parisDay()} />}

        <ChildReportTabs
          childId={childId}
          childFirstName={child.first_name}
          activities={allActivities}
          stats={stats}
          subjectStats={subjectStats}
          hasSub={hasSub}
        />
      </div>
    </div>
  );
}
