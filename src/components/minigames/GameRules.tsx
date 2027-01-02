"use client";

import { useState } from "react";
import { CircleHelp } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassDialog from "@/components/ui/GlassDialog";
import GameDemo from "@/components/minigames/GameDemo";
import type { GameInfo } from "@/lib/minigames/catalog";

/** La démonstration, le but, puis les règles. */
export function GameRules({ game }: { game: GameInfo }) {
  return (
    <div className="space-y-4">
      <GameDemo game={game.gameType} />
      <p className="text-center font-bold text-[var(--greek-blue)]">{game.pitch}</p>
      <ul className="space-y-1 text-center text-sm text-gray-600">
        {game.rules.map((r) => <li key={r}>{r}</li>)}
      </ul>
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
