"use client";

import { GameRules } from "@/components/minigames/GameRules";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Play, Share2 } from "lucide-react";
import Link from "@/components/AppLink";
import Emblem3D from "@/components/Emblem3D";
import StreakFlame from "@/components/StreakFlame";
import GlassButton from "@/components/ui/GlassButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { useToast } from "@/components/Toast";
import MinigamesLeaderboard from "@/components/minigames/MinigamesLeaderboard";
import { GAMES, formatClock, formatDuration, type GameInfo } from "@/lib/minigames/catalog";

export const GAME_CARD = "bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)]";

/** Secondes écoulées depuis `startedAt` (ms), rafraîchies chaque seconde tant que `running`. */
export function useElapsed(startedAt: number, running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return running && startedAt ? Math.max(0, Math.round((now - startedAt) / 1000)) : 0;
}

/**
 * Cadre commun à tous les mini-jeux : retour au catalogue (la partie en cours est annulée pour ne pas compter dans la
 * limite du jour), emblème et nom du jeu, et à droite ce que le jeu veut montrer (chrono, progression).
 */
export function GameFrame({ game, sessionId, right, children }: { game: GameInfo; sessionId: string | null; right?: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const back = async () => {
    if (sessionId) {
      try { await fetch(`/api/child/minigames/session/${sessionId}/abandon`, { method: "POST" }); } catch { /* un abandon manqué n'empêche pas de revenir */ }
    }
    router.push("/child/minigames");
  };
  return (
    <div className="max-w-2xl mx-auto px-4 pt-5 pb-16">
      <div className="flex items-center gap-3 mb-5">
        <GlassIconButton icon={ArrowLeft} onClick={back} color="navy" size="sm" aria-label="Retour aux mini-jeux" />
        <Emblem3D kind={game.emblem} size={40} float={false} />
        <h1 className="font-[family-name:var(--font-display)] text-xl font-bold text-[var(--greek-blue)] flex-1 min-w-0 truncate">{game.label}</h1>
        {right}
      </div>
      {children}
    </div>
  );
}

export function TimerPill({ seconds }: { seconds: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(197,161,72,0.35)] bg-white px-3 py-1 text-sm font-bold tabular-nums text-[var(--greek-blue)]" aria-label={`Temps écoulé : ${formatClock(seconds)}`}>
      <Clock className="w-4 h-4 text-[var(--greek-gold)]" aria-hidden="true" /> {formatClock(seconds)}
    </span>
  );
}

/** Écran d'avant-partie : la partie ne démarre (et ne compte) qu'au clic sur « Commencer ». */
export function GameIntro({ game, streak, onStart, starting, error, resume }: {
  game: GameInfo; streak: number; onStart: () => void; starting: boolean; error?: string | null; resume?: boolean;
}) {
  return (
    <div className={`${GAME_CARD} space-y-5 text-center`}>
      {streak > 0 && (
        <p className="inline-flex items-center gap-1 text-sm font-bold text-[var(--greek-blue)]">
          <StreakFlame size={24} animate={false} /> {streak} jour{streak > 1 ? "s" : ""}
        </p>
      )}
      <GameRules game={game} />
      {error && <p className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
      <GlassButton onClick={onStart} variant="navy" disabled={starting}>
        <Play className="w-4 h-4 fill-current" /> {starting ? "Préparation…" : resume ? "Reprendre" : "Commencer"}
      </GlassButton>
    </div>
  );
}

export function ShareButton({ text }: { text: string }) {
  const { success, error } = useToast();
  const share = async () => {
    try {
      if (typeof navigator.share === "function") { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text);
      success("Résultat copié : colle-le où tu veux.");
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") error("Impossible de partager le résultat.");
    }
  };
  return (
    <GlassButton onClick={share} variant="outline" size="sm"><Share2 className="w-4 h-4" /> Partager mon résultat</GlassButton>
  );
}

function StatTile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-2xl border border-[rgba(197,161,72,0.25)] bg-[var(--greek-cream)]/40 px-3 py-3 text-center min-w-0">
      <div className="text-xl font-bold text-[var(--greek-blue)] tabular-nums flex items-center justify-center gap-1">{value}</div>
      <div className="text-[11px] font-semibold text-gray-500">{label}</div>
    </div>
  );
}

/** Écran de fin : score, temps, série, partage, prochaine grille, puis ce que le jeu ajoute (solution) et le classement. */
export function GameResult({ game, title, subtitle, score, durationSeconds, streak, share, tone = "win", children }: {
  game: GameInfo; title: string; subtitle?: string; score: string; durationSeconds: number | null; streak: number; share: string;
  tone?: "win" | "neutral"; children?: ReactNode;
}) {
  const others = GAMES.filter((g) => g.gameType !== game.gameType);
  return (
    <div className="space-y-5">
      <div className={`${GAME_CARD} text-center`}>
        <div className="mb-2"><Emblem3D kind={tone === "win" ? "trophy" : game.emblem} size={96} /></div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--greek-blue)] mb-1">{title}</h2>
        {subtitle && <p className="text-sm text-gray-600 mb-1">{subtitle}</p>}
        <div className="grid grid-cols-3 gap-3 my-5">
          <StatTile value={score} label="Score" />
          <StatTile value={formatDuration(durationSeconds) ?? "–"} label="Temps" />
          <StatTile value={<><StreakFlame size={24} lit={streak > 0} animate={false} /> {streak}</>} label={streak > 1 ? "Jours de suite" : "Jour de suite"} />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <ShareButton text={share} />
        </div>
      </div>

      {children}

      <MinigamesLeaderboard gameType={game.gameType} />

      <div className={GAME_CARD}>
        <h3 className="text-sm font-bold text-[var(--greek-blue)] mb-3">Continuer à jouer</h3>
        <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {others.map((g) => (
            <li key={g.gameType}>
              <Link href={`/child/minigames/${g.gameType}`} className="flex flex-col items-center gap-1 rounded-2xl border border-[rgba(197,161,72,0.25)] px-2 py-3 text-center hover:border-[var(--greek-gold)] transition-colors">
                <Emblem3D kind={g.emblem} size={44} float={false} />
                <span className="text-xs font-bold text-[var(--greek-blue)]">{g.short}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
