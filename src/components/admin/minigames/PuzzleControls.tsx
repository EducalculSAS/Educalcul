"use client";

import { useState } from "react";
import { Eye, RefreshCw } from "lucide-react";
import GlassDialog from "@/components/ui/GlassDialog";
import GlassMenu from "@/components/ui/GlassMenu";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { useToast } from "@/components/Toast";
import PuzzleBoard, { emptyAnswer } from "@/components/minigames/boards/PuzzleBoard";
import { authHeaders } from "@/lib/authHeaders";
import type { GameInfo } from "@/lib/minigames/catalog";
import { BANDS, type Band, type Puzzle, type PuzzleKey, type PuzzleSetting } from "@/lib/minigames/puzzles";

/** Difficulté d'un jeu de grille, et un menu pour voir ou changer la grille du jour. */
export default function PuzzleControls({ game, initial }: { game: GameInfo & { gameType: PuzzleKey }; initial: PuzzleSetting }) {
  const toast = useToast();
  const [difficulty, setDifficulty] = useState(initial.difficulty);
  const [preview, setPreview] = useState<{ band: Band; puzzle: Puzzle | null } | null>(null);

  const save = async (body: { difficulty?: number; redraw?: true }) => {
    const res = await fetch("/api/admin/minigames/puzzles", {
      method: "PUT",
      headers: { ...(await authHeaders()), "Content-Type": "application/json" },
      body: JSON.stringify({ game: game.gameType, ...body }),
    }).catch(() => null);
    return !!res?.ok;
  };
  const change = async (value: string) => {
    const previous = difficulty;
    const next = Number(value) as PuzzleSetting["difficulty"];
    setDifficulty(next);
    if (!(await save({ difficulty: next }))) {
      setDifficulty(previous);
      toast.error("Le réglage n'a pas été enregistré.");
    }
  };
  const show = async (band: Band) => {
    setPreview((p) => ({ band, puzzle: p?.band === band ? p.puzzle : null }));
    const res = await fetch(`/api/admin/minigames/puzzles?game=${game.gameType}&band=${band}`, { headers: await authHeaders(), cache: "no-store" }).catch(() => null);
    const data = res?.ok ? await res.json() : null;
    if (!data) { toast.error("Grille illisible."); return; }
    setPreview((p) => (p?.band === band ? { band, puzzle: data.puzzle } : p));
  };
  const redraw = async () => {
    if (await save({ redraw: true })) toast.success("Nouvelle grille pour aujourd'hui.");
    else toast.error("La grille n'a pas changé.");
  };

  return (
    <div className="flex items-center gap-2">
      <GlassSegmentedControl
        size="sm"
        options={[{ id: "-1", label: "Facile" }, { id: "0", label: "Moyen" }, { id: "1", label: "Difficile" }]}
        value={String(difficulty)}
        onChange={change}
      />
      <span className="ml-auto">
        <GlassMenu label={`Grille de ${game.label}`} items={[
          { label: "Voir la grille du jour", icon: Eye, onSelect: () => show("college") },
          { label: "Changer la grille du jour", icon: RefreshCw, onSelect: redraw },
        ]} />
      </span>
      {preview && (
        <GlassDialog title={`${game.label} : la grille du jour`} onClose={() => setPreview(null)}>
          <div className="space-y-4">
            <GlassSegmentedControl size="sm" options={BANDS} value={preview.band} onChange={(b) => show(b as Band)} />
            {preview.puzzle
              ? <PuzzleBoard game={game.gameType} puzzle={preview.puzzle} value={emptyAnswer(game.gameType, preview.puzzle)} />
              : <div className="aspect-square" aria-busy="true" />}
          </div>
        </GlassDialog>
      )}
    </div>
  );
}
