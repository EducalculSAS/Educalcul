import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import MathadorGame from "@/components/minigames/MathadorGame";
import StateScreen from "@/components/StateScreen";
import { loadGameEntry } from "@/lib/minigames/hub";
import { openSessionToday } from "@/lib/minigames/oncePerDay";
import { parisDay } from "@/lib/parisDate";

export default async function MathadorPage() {
  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");
  if (authUser.role !== "child") redirect("/dashboard");

  const [{ streak, available, result }, open] = await Promise.all([loadGameEntry(authUser.id, "mathador"), openSessionToday(authUser.id, "mathador")]);
  if (!available) {
    return (
      <StateScreen emblem="gamepad" title="Pas encore pour ta classe" actions={[{ label: "Voir les autres jeux", href: "/child/minigames" }]}>
        Ce mini-jeu commence un peu plus tard dans le programme. Tu le retrouveras quand tu changeras de classe.
      </StateScreen>
    );
  }
  return <MathadorGame day={parisDay()} initialStreak={streak} resumable={!!open} initialResult={result?.kind === "mathador" ? result : null} />;
}
