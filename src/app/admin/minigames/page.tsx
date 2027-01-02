import { supabaseAdmin } from "@/lib/supabaseClient";
import AdminMinigamesClient from "@/components/admin/AdminMinigamesClient";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { loadAdminMinigamesToday } from "@/lib/minigames/adminStats";
import { loadPuzzleSettings } from "@/lib/minigames/puzzles/store";

export default async function AdminMinigamesPage() {
  const [{ data }, today, settings] = await Promise.all([
    // Agrégat sur TOUTES les parties (avant : les 1000 dernières seulement).
    supabaseAdmin.rpc("admin_minigame_stats"),
    loadAdminMinigamesToday(),
    loadPuzzleSettings(),
  ]);
  const statsByType = (data ?? {}) as Record<string, { plays: number; completed: number; totalScore: number }>;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        iconName="gamepad-2"
        title="Mini-jeux"
        subtitle="Fréquentation, difficulté des grilles et parties jouées par les élèves."
      />
      <AdminMinigamesClient stats={statsByType} today={today} settings={settings} />
    </div>
  );
}
