"use client";

import Emblem3D from "@/components/Emblem3D";
import AdminMinigameSessionsPanel from "@/components/admin/AdminMinigameSessionsPanel";
import PuzzleControls from "@/components/admin/minigames/PuzzleControls";
import { isPuzzleKey, type PuzzleSettings } from "@/lib/minigames/puzzles";
import { GAMES } from "@/lib/minigames/catalog";
import type { AdminMinigamesToday } from "@/lib/minigames/adminStats";

type Stats = Record<string, { plays: number; completed: number; totalScore: number }>;

const CARD = "bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)]";

function Kpi({ value, label, hint }: { value: string | number; label: string; hint?: string }) {
  return (
    <div className={`${CARD} p-5`}>
      <div className="text-2xl font-bold text-[var(--greek-blue)] tabular-nums">{value}</div>
      <div className="text-xs font-semibold text-gray-500">{label}</div>
      {hint && <div className="text-xs text-gray-400 mt-1">{hint}</div>}
    </div>
  );
}

export default function AdminMinigamesClient({ stats, today, settings }: { stats: Stats; today: AdminMinigamesToday; settings: PuzzleSettings }) {
  const playsToday = Object.values(today.plays).reduce((a, b) => a + b, 0);
  const completedToday = Object.values(today.completed).reduce((a, b) => a + b, 0);
  const peak = Math.max(1, ...today.last7.map((d) => d.plays));

  return (
    <div className="space-y-6">
      {/* Le jour en un coup d'œil */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <Kpi value={today.players} label="Joueurs aujourd'hui" />
        <Kpi value={playsToday} label="Parties aujourd'hui" hint={`${completedToday} terminée${completedToday > 1 ? "s" : ""}`} />
        <div className={`${CARD} p-5 col-span-2 lg:col-span-1`}>
          <div className="flex items-end gap-1.5 h-10" aria-label="Parties des 7 derniers jours">
            {today.last7.map((d) => (
              <span key={d.day} className="flex-1 rounded-t bg-[var(--greek-gold)]" style={{ height: `${Math.max(6, Math.round((d.plays / peak) * 100))}%`, opacity: d.plays ? 1 : 0.25 }} title={`${d.day} : ${d.plays} partie${d.plays > 1 ? "s" : ""}`} />
            ))}
          </div>
          <div className="text-xs font-semibold text-gray-500 mt-2">Parties sur 7 jours</div>
        </div>
      </div>

      {/* Chaque jeu */}
      <div className="grid md:grid-cols-2 gap-4">
        {GAMES.map((g) => {
          const s = stats[g.gameType] || { plays: 0, completed: 0, totalScore: 0 };
          const rate = s.plays > 0 ? Math.round((s.completed / s.plays) * 100) : null;
          return (
            <div key={g.gameType} className={`${CARD} p-5 flex flex-col gap-3`}>
              <div className="flex items-center gap-3">
                <Emblem3D kind={g.emblem} size={48} float={false} />
                <div className="min-w-0">
                  <h3 className="font-bold text-[var(--greek-blue)] truncate">{g.label}</h3>
                  <p className="text-xs text-gray-500">{g.pitch}</p>
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  [today.plays[g.gameType] || 0, "aujourd'hui"],
                  [s.plays, "au total"],
                  [rate === null ? "–" : `${rate} %`, "terminées"],
                ].map(([v, l]) => (
                  <div key={l as string} className="rounded-xl bg-[var(--greek-cream)]/50 px-2 py-2">
                    <dd className="font-bold text-[var(--greek-blue)] tabular-nums">{v}</dd>
                    <dt className="text-[10px] font-semibold text-gray-500">{l}</dt>
                  </div>
                ))}
              </dl>
              {isPuzzleKey(g.gameType) && <PuzzleControls game={{ ...g, gameType: g.gameType }} initial={settings[g.gameType]} />}
            </div>
          );
        })}
      </div>

      <AdminMinigameSessionsPanel />
    </div>
  );
}
