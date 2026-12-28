import { Suspense } from "react";
import { redirect } from "next/navigation";
import ForumApp from "@/components/forum/ForumApp";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import type { PageSearchParams } from "@/components/forum/ForumPage";
import { loadForumInitial } from "@/lib/forumRead";
import { getServerUser } from "@/lib/supabase/server";

export default async function AdminForumPage({ searchParams }: { searchParams: PageSearchParams }) {
  const [me, sp] = await Promise.all([getServerUser(), searchParams]);
  if (me?.role !== "admin") redirect("/auth/connexion");
  const initial = await loadForumInitial(me, sp);
  return (
    <div className="space-y-6">
      <AdminPageHeader
        iconName="message-square"
        title="Modération du forum"
        subtitle="Catégories, sujets et réponses de toute la communauté (élèves et parents)."
      />
      <Suspense fallback={null}>
        <ForumApp role="admin" initial={initial} />
      </Suspense>
    </div>
  );
}
