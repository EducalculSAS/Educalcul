import CheckMark from "@/components/ui/CheckMark";
import Link from "@/components/AppLink";
import PageHero from "@/components/PageHero";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import StreakFlame from "@/components/StreakFlame";
import Emblem3D from "@/components/Emblem3D";
import { getServerUser } from "@/lib/supabase/server";
import { loadMinigamesHub } from "@/lib/minigames/hub";
import { GAMES, GAME_BY_KEY, formatDuration, scoreLabel } from "@/lib/minigames/catalog";
import { loadLeaderboard } from "@/lib/minigames/leaderboard";
import MinigamesLeaderboard from "@/components/minigames/MinigamesLeaderboard";

const CARD = "bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)]";
export default async function MinigamesPage() {
  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");
  if (authUser.role !== "child") redirect("/dashboard");

  const [hub, board] = await Promise.all([
    loadMinigamesHub(authUser.id),
    // Un classement illisible ne doit pas empêcher de jouer.
    loadLeaderboard(authUser.id, GAMES[0].gameType, "week").catch(() => null),
  ]);

  return (
    <div className="min-h-screen bg-[var(--greek-cream)]">
      <PageHero
        back={{ href: "/child/dashboard", label: "Tableau de bord" }}
        emblem="gamepad"
        title="Mini-jeux"
        actions={hub.bestStreak > 0 ? <StreakFlame count={hub.bestStreak} size={56} animate={false} /> : undefined}
      />

      <div className="container mx-auto max-w-6xl px-4 pb-12 space-y-8">
        {/* Les jeux */}
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {hub.games.map((g) => {
            const info = GAME_BY_KEY[g.gameType];
            const done = g.today;
            const time = done ? formatDuration(done.durationSeconds) : null;
            return (
              <li key={g.gameType}>
                <Link href={`/child/minigames/${g.gameType}`} className="group block h-full" aria-label={`${info.label}${done ? ", fait aujourd'hui" : ", à jouer"}`}>
                  <div className={`${CARD} h-full flex flex-col hover:shadow-xl hover:-translate-y-1 transition-[transform,box-shadow] duration-300`}>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <span className="transition-transform duration-300 group-hover:scale-110"><Emblem3D kind={info.emblem} size={72} float={false} /></span>
                      {done && <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 border border-green-200 px-3 py-1 text-xs font-bold text-green-700"><CheckMark className="w-3.5 h-3.5" /> Fait</span>}
                    </div>
                    <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-3">{info.label}</h3>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-3 border-t border-[rgba(197,161,72,0.2)]">
                      <span className="text-sm font-bold text-[var(--greek-blue)] inline-flex items-center gap-1 min-w-0">
                        <span className="truncate">{done ? `${scoreLabel(done.score)}${time ? ` · ${time}` : ""}` : "Jouer"}</span>
                        <ArrowRight className="w-4 h-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                      </span>
                      <StreakFlame lit={g.streak > 0} count={g.streak} size={40} animate={false} />
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        <MinigamesLeaderboard gameType={GAMES[0].gameType} selectable initial={board} />
      </div>
    </div>
  );
}
