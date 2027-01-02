import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import ChildMentalMath from "@/components/mentalMath/ChildMentalMath";
import { getServerUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";
import { activeLevels, startLevel } from "@/lib/mentalMath/settings";

export default async function ChildMentalMathPage() {
  const user = await getServerUser();
  if (!user) redirect("/auth/connexion");
  if (user.role !== "child") redirect("/dashboard");

  const [settings, { data }] = await Promise.all([
    loadMentalMathSettings(),
    supabaseAdmin.from("users").select("grade_level").eq("id", user.id).maybeSingle(),
  ]);
  const levels = activeLevels(settings);

  return (
    <div className="min-h-screen bg-[var(--greek-cream)] pb-12">
      <PageHero
        back={{ href: "/child/dashboard", label: "Tableau de bord" }}
        emblem="calculator"
        title="Automatismes"
        badge="Entraînement"
        subtitle="Le calcul mental de ta classe, les tables et les nombres à connaître."
        width="4xl"
      />
      <div className="container mx-auto max-w-4xl px-4">
        <ChildMentalMath
          levels={levels}
          start={startLevel(levels, data?.grade_level)}
          tableMax={settings.tableMax}
        />
      </div>
    </div>
  );
}
