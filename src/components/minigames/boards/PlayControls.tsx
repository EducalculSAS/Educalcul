"use client";

import { Lightbulb, Trash2, Undo2 } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";

/** Comme sur les jeux LinkedIn : « Tout effacer » en haut de la grille… */
export function ClearControl({ disabled, onClear, children }: { disabled: boolean; onClear: () => void; children?: React.ReactNode }) {
  return (
    <div className="mx-auto mb-2 flex w-full max-w-[420px] items-center justify-between">
      {children}
      <GlassButton onClick={onClear} variant="ghost" size="sm" disabled={disabled}>
        <Trash2 className="w-4 h-4" /> Tout effacer
      </GlassButton>
    </div>
  );
}

/** … « Annuler » et « Indice » (avec son compte à rebours) en dessous. */
export default function PlayControls({ canUndo, hintWait, hinting, onUndo, onHint }: {
  canUndo: boolean; hintWait: number; hinting: boolean; onUndo: () => void; onHint: () => void;
}) {
  return (
    <div className="mt-4 flex items-center justify-center gap-3">
      <GlassButton onClick={onUndo} variant="ghost" size="sm" disabled={!canUndo}>
        <Undo2 className="w-4 h-4" /> Annuler
      </GlassButton>
      <GlassButton onClick={onHint} variant="gold" size="sm" disabled={hintWait > 0 || hinting}>
        <Lightbulb className="w-4 h-4" /> <span className="tabular-nums">{hintWait > 0 ? `Indice · ${hintWait} s` : "Indice"}</span>
      </GlassButton>
    </div>
  );
}
