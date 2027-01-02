"use client";

import { useEffect, useRef, useState } from "react";
import PuzzleBoard, { type Answer } from "@/components/minigames/boards/PuzzleBoard";
import Tex from "@/components/mentalMath/Tex";
import type { GameKey } from "@/lib/minigames/catalog";
import { generateFil } from "@/lib/minigames/puzzles/fil";
import { generateParcelles } from "@/lib/minigames/puzzles/parcelles";
import { generateTemples } from "@/lib/minigames/puzzles/temples";
import { seededRand } from "@/lib/minigames/puzzles/random";

/** Les étapes d'une petite partie jouée toute seule. */
function frames(game: GameKey): React.ReactNode[] {
  const rand = seededRand("démonstration");
  if (game === "mathador") {
    const lines = ["5 × 4 = 20", "20 + 6 = 26", "26 − 1 = 25"];
    return Array.from({ length: lines.length + 1 }, (_, n) => (
      <div key={n} className="space-y-2 text-center font-bold text-[var(--greek-blue)]">
        <p className="text-sm">Nombres <Tex>{"5 ; 4 ; 6 ; 1"}</Tex> · cible <Tex>25</Tex></p>
        {lines.map((l, i) => <p key={l} className={i < n ? "" : "invisible"}><Tex>{l}</Tex></p>)}
      </div>
    ));
  }
  const board = (puzzle: Parameters<typeof PuzzleBoard>[0]["puzzle"], answers: Answer[]) =>
    answers.map((value, n) => <PuzzleBoard key={n} game={game} puzzle={puzzle} value={value} />);
  if (game === "fil") {
    const { puzzle, solution } = generateFil(4, "primaire", rand);
    return board(puzzle, Array.from({ length: solution.length + 1 }, (_, n) => solution.slice(0, n)));
  }
  if (game === "temples") {
    const { puzzle, solution } = generateTemples(3, "primaire", rand);
    return board(puzzle, Array.from({ length: solution.length + 1 }, (_, n) => solution.map((v, i) => (i < n ? v : 0))));
  }
  const { puzzle, solution } = generateParcelles(4, "primaire", rand);
  return board(puzzle, Array.from({ length: solution.length + 1 }, (_, n) => solution.slice(0, n)));
}

/** La démonstration n'avance que lorsqu'elle est à l'écran ; sans animation demandée, elle montre la fin. */
export default function GameDemo({ game }: { game: GameKey }) {
  const [steps] = useState(() => frames(game));
  const [step, setStep] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const speed = game === "fil" ? 350 : 900;

  useEffect(() => {
    let visible = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    if (box.current) observer.observe(box.current);
    // Quelques temps d'arrêt sur la grille finie avant de recommencer.
    const id = window.setInterval(() => {
      if (still) setStep(steps.length - 1);
      else if (visible) setStep((s) => (s + 1) % (steps.length + 4));
    }, speed);
    return () => { window.clearInterval(id); observer.disconnect(); };
  }, [steps.length, speed]);

  return (
    <div ref={box} className="pointer-events-none mx-auto w-full max-w-[220px]" aria-hidden="true">
      {steps[Math.min(step, steps.length - 1)]}
    </div>
  );
}
