import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import ChildMentalMath from "@/components/mentalMath/ChildMentalMath";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { enabledThemes } from "@/lib/mentalMath/settings";

export default async function ChildMentalMathPage() {
  const user = await getServerUser();
  if (!user) redirect("/auth/connexion");
  if (user.role !== "child") redirect("/dashboard");

  const [settings, { data }] = await Promise.all([
    loadMentalMathSettings(),
    supabaseAdmin.from("users").select("grade_level").eq("id", user.id).maybeSingle(),
  ]);
  const themes = enabledThemes(settings);

  return (
    <div className="min-h-screen bg-[var(--greek-cream)] pb-12">
      <PageHero
        back={{ href: "/child/dashboard", label: "Tableau de bord" }}
        emblem="calculator"
        title="Calcul mental"
        badge="Entraînement"
        subtitle="Les tables, les nombres à connaître et des calculs corrigés tout de suite."
        width="4xl"
      />
      <div className="container mx-auto max-w-4xl px-4">
        <ChildMentalMath
          themes={themes}
          recommended={themes.filter((id) => settings.themes[id].levels.includes(data?.grade_level ?? ""))}
          tableMax={settings.tableMax}
        />
      </div>
    </div>
  );
}
