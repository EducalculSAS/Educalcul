import { notFound, redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import PuzzleGame from "@/components/minigames/PuzzleGame";
import { loadGameEntry } from "@/lib/minigames/hub";
import { openSessionToday } from "@/lib/minigames/oncePerDay";
import { isPuzzleKey } from "@/lib/minigames/puzzles";
import { parisDay } from "@/lib/parisDate";

export default async function PuzzlePage({ params }: { params: Promise<{ game: string }> }) {
  const [{ game }, authUser] = await Promise.all([params, getServerUser()]);
  if (!authUser) redirect("/auth/connexion");
  if (authUser.role !== "child") redirect("/dashboard");
  if (!isPuzzleKey(game)) notFound();

  const [{ streak, result }, open] = await Promise.all([loadGameEntry(authUser.id, game), openSessionToday(authUser.id, game)]);
  return <PuzzleGame key={game} gameType={game} day={parisDay()} initialStreak={streak} resumable={!!open} initialResult={result?.kind === "puzzle" ? result : null} />;
}
