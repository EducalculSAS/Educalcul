import { Suspense } from "react";
import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import { loadForumInitial } from "@/lib/forumRead";
import { getServerUser } from "@/lib/supabase/server";
import ForumApp from "./ForumApp";

const COPY = {
  child: { badge: "Élèves", subtitle: "Pose tes questions, aide les autres et partage tes astuces." },
  parent: { badge: "Parents", subtitle: "Entraide, conseils et suivi de la scolarité de vos enfants." },
} as const;

export type PageSearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Page forum des espaces élève et parent : même en-tête, même forum. */
export default async function ForumPage({ role, searchParams }: { role: "child" | "parent"; searchParams: PageSearchParams }) {
  const [me, sp] = await Promise.all([getServerUser(), searchParams]);
  if (!me) redirect("/auth/connexion");
  const initial = await loadForumInitial(me, sp);
  const copy = COPY[role];
  return (
    <div className="w-full min-h-screen bg-[var(--greek-cream)]">
      <PageHero back={{ href: `/${role}/dashboard`, label: "Tableau de bord" }} emblem="chat" title="Le forum" badge={copy.badge} subtitle={copy.subtitle} />
      <div className="px-4 pb-16 max-w-6xl mx-auto">
        <Suspense fallback={null}>
          <ForumApp role={role} initial={initial} />
        </Suspense>
      </div>
    </div>
  );
}
