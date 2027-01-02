import { redirect } from "next/navigation";
import { getContentAccess } from "@/lib/access/content";
import type { ComponentProps } from "react";
import { selectAllPages } from "@/lib/selectAllPages";
import PageHero from "@/components/PageHero";

import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import QuizCatalog from "@/components/child/QuizCatalog";
import { resolveLevelScope } from "@/lib/childCatalog";
import { groupByCourse } from "@/lib/courseFolders";
import { loadPublishedCatalog, loadPublishedFolders } from "@/lib/childCatalogLoaders";
import { rowGuard } from "@/lib/validate";

type Props = ComponentProps<typeof QuizCatalog>;
const isFolder = rowGuard<Props["allFolders"][number]>({ id: "number", name: "string" });
const isQuiz = rowGuard<Props["allQuizzes"][number]>({ id: "id", title: "string" });
import { visibleLevels } from "@/lib/specialties";
import { readFolderCookie } from "@/lib/adminFolderPage";
import { isRecovered } from "@/lib/attemptNote";

export default async function ChildQuizPage({
  searchParams,
}: {
  searchParams: Promise<{ course?: string }>;
}) {
  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");
  if (authUser.role !== "child") redirect("/dashboard");

  const { course: filterCourseId } = await searchParams;

  // Niveau, dossiers et progression sont indépendants : ils partent ensemble.
  const [{ data: userData }, allFolders, attempts, access] = await Promise.all([
    supabaseAdmin.from("users").select("grade_level, extra_levels").eq("id", authUser.id).maybeSingle(),
    loadPublishedFolders("quiz_folders", "*", isFolder, { byDisplayOrder: true }),
    selectAllPages<{ quiz_id: string; attempts_history: unknown[] | null }>((from, to) =>
      supabaseAdmin
        .from("user_quiz_attempts")
        .select("quiz_id, attempts_history")
        .eq("user_id", authUser.id)
        .order("id")
        .range(from, to),
    ),
    // Ce que la formule ouvre.
    getContentAccess(authUser.authId),
  ]);
  // Classe principale + niveaux en plus (maths expertes, niveau attribué par l'admin).
  const scope = resolveLevelScope(allFolders, visibleLevels(userData?.grade_level, userData?.extra_levels));

  // Seul le sous-arbre du niveau de l'élève, paginé (voir childCatalog.ts).
  // Pas de content_json : il n'est chargé qu'à l'ouverture d'un quiz.
  const allQuizzesRaw = await loadPublishedCatalog(
    "quizzes",
    `id, title, description, course_id, folder_id,
      time_limit_minutes, min_score_percent, status, type,
      difficulty_level, level, max_attempts, grading_type,
      estimated_time, created_at, updated_at, display_order,
      courses (title, chapter_order, thumbnail_url)`,
    {
      courseId: filterCourseId ?? null,
      folderIds: scope.folderIds,
    },
    isQuiz,
  );
  // Les contenus fermés par la formule restent listés avec un verrou, sans leur texte.
  const lockedIds: string[] = [];
  const allQuizzes = allQuizzesRaw.map((item) => {
    if (access.canQuiz(item)) return item;
    lockedIds.push(String(item.id));
    return { ...item, description: undefined };
  });

  const catalog = groupByCourse(allFolders, allQuizzes);

  const initialProgress: Record<string, { status: string; score: number; attempts: number }> = {};
  for (const a of attempts || []) {
    const history = (a.attempts_history || []) as { passed?: boolean; score_percent?: number; recovered?: boolean }[];
    if (history.length === 0) continue;
    const everPassed = history.some((h) => h.passed === true);
    const best = history.reduce((max: number, h) => Math.max(max, h.score_percent ?? 0), 0);
    initialProgress[a.quiz_id] = { status: isRecovered(history) ? "recovered" : everPassed ? "passed" : "failed", score: best, attempts: history.length };
  }

  return (
    <div className="min-h-screen bg-[var(--greek-cream)]">
      {/* Hero Header */}
      <PageHero back={{ href: "/child/dashboard", label: "Tableau de bord" }} emblem="quiz" title="Quiz" badge="Défi" subtitle="Vérifie ce que tu as retenu, chapitre par chapitre." />
      <div className="container mx-auto px-4 pb-12 max-w-6xl" data-tour="catalog">
        <QuizCatalog
          initialFolderId={await readFolderCookie("child_quiz_folder")}
          allFolders={catalog.folders}
          allQuizzes={catalog.items}
          levelFolderId={scope.levelFolderId}
          rootFolderIds={scope.rootFolderIds}
          initialProgress={initialProgress}
          filterCourseId={filterCourseId ?? null}
          lockedIds={lockedIds}
        />
      </div>
    </div>
  );
}
