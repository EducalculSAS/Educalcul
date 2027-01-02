"use client";

import { useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import PuzzleBoard, { emptyAnswer, isFull, type Answer } from "@/components/minigames/boards/PuzzleBoard";
import { GAME_CARD, GameFrame, GameIntro, GameResult, TimerPill, useElapsed } from "@/components/minigames/GameShell";
import { checkBadges } from "@/components/minigames/checkBadges";
import { GAME_BY_KEY, scoreLabel, shareText } from "@/lib/minigames/catalog";
import { checkPuzzle, type Puzzle, type PuzzleKey } from "@/lib/minigames/puzzles";
import type { PuzzleResult } from "@/lib/minigames/hub";

/** Déroulé commun aux jeux de grille : la partie s'enregistre toute seule dès que la grille est juste. */
export default function PuzzleGame({ gameType, day, initialStreak, initialResult, resumable = false }: {
  gameType: PuzzleKey; day: string; initialStreak: number; initialResult: PuzzleResult | null; resumable?: boolean;
}) {
  const game = GAME_BY_KEY[gameType];
  const [result, setResult] = useState<PuzzleResult | null>(initialResult);
  const [session, setSession] = useState<{ id: string; puzzle: Puzzle; startedAt: number } | null>(null);
  const [answer, setAnswer] = useState<Answer>([]);
  const [streak, setStreak] = useState(initialStreak);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const elapsed = useElapsed(session?.startedAt ?? 0, !!session && !result);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch(`/api/child/minigames/${gameType}/start`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Impossible de démarrer la partie."); return; }
      setAnswer(emptyAnswer(gameType, data.puzzle));
      setSession({ id: data.sessionId, puzzle: data.puzzle, startedAt: new Date(data.startedAt).getTime() });
    } catch {
      setError("Connexion interrompue. Vérifie ta connexion puis réessaie.");
    } finally {
      setStarting(false);
    }
  };

  const submit = async (solved: Answer) => {
    if (!session || sending.current) return;
    sending.current = true;
    setError(null);
    try {
      const res = await fetch(`/api/child/minigames/${gameType}/${session.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: solved }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Impossible d'enregistrer ta réussite."); return; }
      setResult({ kind: "puzzle", score: data.score, durationSeconds: data.durationSeconds, puzzle: session.puzzle, answer: solved });
      setStreak((s) => s + 1);
      checkBadges();
    } catch {
      setError("Connexion interrompue : touche la grille pour réessayer.");
    } finally {
      sending.current = false;
    }
  };

  const change = (next: Answer) => {
    setAnswer(next);
    if (session && checkPuzzle(gameType, session.puzzle, next)) void submit(next);
  };

  if (result) {
    return (
      <GameFrame game={game} sessionId={null}>
        <GameResult
          game={game}
          title="Grille réussie"
          score={scoreLabel(result.score)}
          durationSeconds={result.durationSeconds}
          streak={streak}
          share={shareText(game, { date: day, score: result.score, durationSeconds: result.durationSeconds, streak })}
        >
          {Array.isArray(result.answer) && (
            <div className={GAME_CARD}><PuzzleBoard game={gameType} puzzle={result.puzzle} value={result.answer as Answer} /></div>
          )}
        </GameResult>
      </GameFrame>
    );
  }

  if (!session) {
    return (
      <GameFrame game={game} sessionId={null}>
        <GameIntro game={game} streak={streak} facts={["Une grille par jour", "Sans limite de temps", "10 points"]} onStart={start} resume={resumable} starting={starting} error={error} />
      </GameFrame>
    );
  }

  const wrong = isFull(gameType, session.puzzle, answer) && !checkPuzzle(gameType, session.puzzle, answer);
  return (
    // Pas d'abandon au retour : la grille se reprend plus tard, le temps continue.
    <GameFrame game={game} sessionId={null} right={<TimerPill seconds={elapsed} />}>
      <div className={GAME_CARD}>
        <p className={`mb-4 text-center text-sm ${error || wrong ? "font-semibold text-red-600" : "text-gray-600"}`} role="status">
          {error ?? (wrong ? "Presque : quelque chose ne va pas encore." : game.rules[0])}
        </p>
        <PuzzleBoard game={gameType} puzzle={session.puzzle} value={answer} onChange={change} />
        <div className="mt-4 text-center">
          <GlassButton onClick={() => { setError(null); setAnswer(emptyAnswer(gameType, session.puzzle)); }} variant="ghost" size="sm">
            <RotateCcw className="w-4 h-4" /> Effacer
          </GlassButton>
        </div>
      </div>
    </GameFrame>
  );
}
