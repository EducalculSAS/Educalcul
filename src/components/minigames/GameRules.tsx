"use client";

import { useState } from "react";
import { CircleHelp } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import GameDemo from "@/components/minigames/GameDemo";
import type { GameInfo } from "@/lib/minigames/catalog";

/** La démonstration puis les règles en quelques lignes. */
export function GameRules({ game }: { game: GameInfo }) {
  return (
    <div className="space-y-4">
      <GameDemo game={game.gameType} />
      <ol className="space-y-2">
        {game.rules.map((r, i) => (
          <li key={r} className="flex gap-3 text-sm text-gray-700">
            <span className="w-6 h-6 shrink-0 rounded-full bg-[var(--greek-blue)] text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
            <span>{r}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Pendant la partie : les règles restent à portée de main. */
export function RulesButton({ game }: { game: GameInfo }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <GlassButton onClick={() => setOpen(true)} variant="ghost" size="sm">
        <CircleHelp className="w-4 h-4" /> Règles
      </GlassButton>
      {open && (
        <GlassDialog title="Comment jouer" onClose={() => setOpen(false)}>
          <div className="text-left"><GameRules game={game} /></div>
        </GlassDialog>
      )}
    </>
  );
}
