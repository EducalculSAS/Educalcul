import PageHero from "@/components/PageHero";
import MathText from "@/components/MathText";
import Emblem3D, { type EmblemKind } from "@/components/Emblem3D";
import Link from "@/components/AppLink";
import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { addDays, getChildPrefs, parisDay } from "@/lib/studentStats";
import { buildExamPlan, examInfo, type PlanSession } from "@/lib/examPlan";
import ExamControls from "@/components/child/ExamControls";
import CatalogEmptyState from "@/components/child/content/CatalogEmptyState";
import { getContentAccess } from "@/lib/access/content";

const EMBLEM: Record<PlanSession["kind"], EmblemKind> = { course: "book", exercise: "pencil", review: "clock", rest: "moon" };
const DAY_NAMES = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long" });
const dayName = (iso: string) => DAY_NAMES[(new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7];

export default async function ExamensPage() {
  const user = await getServerUser();
  if (!user) redirect("/auth/connexion");
  if (user.role !== "child") redirect("/dashboard");

  const [{ data: child }, prefs, access] = await Promise.all([
    supabaseAdmin.from("users").select("grade_level, onboarding_quiz_score").eq("id", user.id).maybeSingle(),
    getChildPrefs(user.id),
    getContentAccess(user.authId),
  ]);
  const today = parisDay();
  const info = examInfo(child?.grade_level, today);
  const examDate = prefs.examDate && prefs.examDate >= today ? prefs.examDate : null;
  const [plan, { data: practice }] = await Promise.all([
    examDate ? buildExamPlan({ id: user.id, gradeLevel: child?.grade_level ?? null, placementScore: child?.onboarding_quiz_score ?? null }, examDate, today, access) : null,
    access.rules.exams && child?.grade_level
      ? supabaseAdmin.from("exercises").select("id, title").eq("status", "published").eq("level", child.grade_level).eq("category", "examen").limit(12)
      : { data: [] as { id: string; title: string }[] },
  ]);

  return (
    <div className="min-h-screen bg-[var(--greek-cream)] pb-12">
      <PageHero
        back={{ href: "/child/dashboard", label: "Tableau de bord" }}
        emblem="cap"
        title={info.label}
        badge="Préparation"
        subtitle="Un parcours en 4 semaines construit avec ton programme, tes erreurs et des sujets d'entraînement."
        width="4xl"
        actions={plan && !plan.past ? (
          <div className="bg-white/10 rounded-2xl px-6 py-4 text-center border border-[rgba(197,161,72,0.25)]">
            <div className="text-4xl font-bold text-[var(--greek-gold)]">J-{plan.daysLeft}</div>
            <div className="text-xs opacity-80">{fmt(examDate!)}</div>
          </div>
        ) : undefined}
      />

      <div className="container mx-auto max-w-4xl px-4 space-y-6">
        <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-6">
          <ExamControls examDate={examDate} suggestedDate={info.suggestedDate} suggestedLabel={info.suggestedDate ? `${info.label.split(":")[0]} : ${fmt(info.suggestedDate)}` : ""} canSchedule={!!plan && !plan.past} />
          <p className="text-xs text-gray-400 mt-3">{info.note}</p>
        </div>

        {!plan && (
          <div className="bg-white rounded-[20px] border border-dashed border-[var(--greek-gold)] p-8 text-center text-gray-500">
            <div className="mb-2"><Emblem3D kind="calendar" size={72} /></div>
            Choisis la date de l&apos;examen pour voir ton parcours semaine par semaine.
          </div>
        )}

        {plan && plan.current === null && !plan.past && (
          <div className="rounded-[20px] bg-[var(--greek-gold)]/15 border border-[rgba(197,161,72,0.4)] p-5 text-sm text-[var(--greek-blue)]">
            Le parcours des 4 dernières semaines démarre le <strong>{fmt(plan.startFinal)}</strong>. D&apos;ici là, avance dans ton parcours et fais ta séance « à revoir » : tout compte.
          </div>
        )}

        {plan?.weeks.map((week) => (
          <section key={week.index} className={`bg-white rounded-[20px] border shadow-sm p-6 ${plan.current === week.index ? "border-[var(--greek-gold)] ring-2 ring-[var(--greek-gold)]/30" : "border-[rgba(197,161,72,0.25)]"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
              <h2 className="text-lg font-bold text-[var(--greek-blue)]">Semaine {week.index + 1} · <MathText text={week.title} /></h2>
              <span className="text-xs font-semibold text-gray-400">{fmt(week.start)} → {fmt(week.end)}{plan.current === week.index ? " · en cours" : ""}</span>
            </div>
            <p className="text-sm text-gray-500 mb-4">{week.goal}</p>
            <ul className="space-y-2">
              {week.sessions.length === 0 && <li className="text-sm text-gray-400">Séances à venir : le contenu de ton niveau est en cours de publication.</li>}
              {week.sessions.map((s, i) => {
                return (
                  <li key={i}>
                    <Link href={s.href} className="flex items-center gap-3 rounded-xl border border-[rgba(197,161,72,0.2)] bg-[var(--greek-cream)]/40 hover:bg-[var(--greek-cream)] px-4 py-3 transition-colors">
                      <Emblem3D kind={EMBLEM[s.kind]} size={34} float={false} className="shrink-0" />
                      <span className="flex-1 min-w-0 text-sm font-medium text-gray-800 truncate"><MathText text={s.title} /></span>
                      <span className="text-xs text-gray-400 whitespace-nowrap">{dayName(addDays(week.start, s.day))} {fmt(addDays(week.start, s.day))}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <section className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-6">
          <h2 className="text-lg font-bold text-[var(--greek-blue)] mb-1">Sujets d&apos;entraînement</h2>
          <p className="text-sm text-gray-500 mb-4">Des exercices de la forme de l&apos;examen, corrigés pas à pas.</p>
          {!access.rules.exams ? (
            <CatalogEmptyState emblem="lock" title="Sujets d'examen">Les sujets d&apos;examen font partie des formules Solo et Family.</CatalogEmptyState>
          ) : (practice ?? []).length === 0 ? (
            <p className="text-sm text-gray-400">Les sujets d&apos;entraînement de ton niveau arrivent bientôt. En attendant, les exercices les plus difficiles de ton niveau sont proposés dans le parcours.</p>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-2">
              {(practice ?? []).map((e) => (
                <li key={e.id} className="min-w-0">
                  <Link href={`/child/exercises/${e.id}`} className="flex items-center gap-3 h-full rounded-xl border border-[rgba(197,161,72,0.2)] px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-[var(--greek-cream)] transition-colors"><Emblem3D kind="pencil" size={30} float={false} className="shrink-0" /><span className="min-w-0"><MathText text={e.title} /></span></Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
