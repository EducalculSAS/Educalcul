import { FINISHED } from "@/lib/cosmetics/stats";
import StateScreen from "@/components/StateScreen";
import { redirect } from "next/navigation";
import { realEmail } from "@/lib/childEmail";

import { getServerUser, createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { USER_SELECT_COLUMNS } from "@/lib/userColumns";
import ChildProfileSettings from "@/components/child/ChildProfileSettings";

export default async function ChildProfilePage() {
  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");

  // getSession() (pas getUser()) : le middleware vient déjà de vérifier la
  // session sur cette même requête, pas besoin d'un second aller-retour
  // réseau juste pour lire les identités liées (affichage non sensible).
  const supabase = await createSupabaseServerClient();
  const count = (table: "user_course_progress" | "user_exercise_attempts" | "user_badges" | "minigame_sessions") =>
    supabaseAdmin.from(table).select("id", { count: "exact", head: true }).eq("user_id", authUser.id);
  const [{ data: { session } }, { data: userData }, { count: coursesCount }, { count: exercisesCount }, { count: badgesCount }, { count: minigamesCount }] = await Promise.all([
    supabase.auth.getSession(),
    supabaseAdmin.from("users").select(USER_SELECT_COLUMNS).eq("id", authUser.id).maybeSingle(),
    count("user_course_progress"),
    count("user_exercise_attempts").or(FINISHED),
    count("user_badges"),
    count("minigame_sessions").eq("status", "completed"),
  ]);
  const au = session?.user;
  const googleLinked = !!au?.identities?.some((id) => id.provider === "google");
  if (!userData) {
    return (
      <StateScreen emblem="profile" title="Profil introuvable" actions={[{ label: "Retour au tableau de bord", href: "/child/dashboard" }]}>
        Nous n&apos;avons pas retrouvé ton profil. Reconnecte-toi, ou demande à ton parent de vérifier ton compte.
      </StateScreen>
    );
  }
  // Un enfant sans e-mail a une adresse technique côté Auth : elle ne s'affiche jamais.
  if (!userData.email && realEmail(au?.email)) userData.email = realEmail(au?.email);

  return (
    <div className="min-h-screen bg-[var(--greek-cream)]">
      <ChildProfileSettings
          user={userData}
          googleLinked={googleLinked}
          activityCounts={{ courses: coursesCount ?? 0, exercises: exercisesCount ?? 0, badges: badgesCount ?? 0, minigames: minigamesCount ?? 0 }}
        />
    </div>
  );
}
