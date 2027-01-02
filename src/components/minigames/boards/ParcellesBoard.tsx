"use client";

import { useRef, useState, type PointerEvent } from "react";
import Tex from "@/components/mentalMath/Tex";
import { rectCells, rectOk, type ParcellesPuzzle, type Rect } from "@/lib/minigames/puzzles/parcelles";
import { BOARD, cellAt, gridStyle } from "./grid";

const span = (a: number, b: number, size: number): Rect => {
  const r = Math.min(Math.floor(a / size), Math.floor(b / size)), c = Math.min(a % size, b % size);
  return { r, c, w: Math.abs((a % size) - (b % size)) + 1, h: Math.abs(Math.floor(a / size) - Math.floor(b / size)) + 1 };
};

/** Glisser d'un coin à l'autre trace une parcelle ; toucher une parcelle l'efface. */
export default function ParcellesBoard({ puzzle, value, onChange }: { puzzle: ParcellesPuzzle; value: Rect[]; onChange?: (rects: Rect[]) => void }) {
  const { size, clues } = puzzle;
  const from = useRef<number | null>(null);
  const [preview, setPreview] = useState<Rect | null>(null);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(e, size);
    if (cell === null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = cell;
    setPreview(span(cell, cell, size));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(e, size);
    if (from.current !== null && cell !== null) setPreview(span(from.current, cell, size));
  };
  const up = () => {
    from.current = null;
    setPreview(null);
    if (!preview) return;
    const cells = rectCells(preview, size);
    const others = value.filter((rect) => !rectCells(rect, size).some((x) => cells.includes(x)));
    // Une seule case : on efface ce qu'il y avait dessous.
    onChange?.(cells.length > 1 ? [...others, preview] : others);
  };

  const area = (rect: Rect) => ({ gridColumn: `${rect.c + 1} / span ${rect.w}`, gridRow: `${rect.r + 1} / span ${rect.h}` });
  return (
    <div
      className={`${BOARD} border-2 border-[var(--greek-blue)]`}
      role="application"
      aria-label="Grille des parcelles"
      onPointerDown={onChange ? down : undefined}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => { from.current = null; setPreview(null); }}
    >
      <div className="grid h-full" style={gridStyle(size)}>
        {Array.from({ length: size * size }, (_, i) => <div key={i} className="border border-[rgba(197,161,72,0.3)]" />)}
      </div>
      <div className="pointer-events-none absolute inset-0 grid" style={gridStyle(size)}>
        {value.map((rect) => (
          <div key={`${rect.r}-${rect.c}`} style={area(rect)} className={`m-0.5 rounded-lg border-2 ${rectOk(rect, puzzle) ? "border-green-600 bg-green-600/20" : "border-[var(--greek-gold)] bg-[rgba(197,161,72,0.22)]"}`} />
        ))}
      </div>
      {preview && (
        <div className="pointer-events-none absolute inset-0 grid" style={gridStyle(size)}>
          <div style={area(preview)} className="m-0.5 rounded-lg border-2 border-dashed border-[var(--greek-blue)] bg-[var(--greek-blue)]/10" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 grid" style={gridStyle(size)}>
        {clues.map((k) => (
          <div key={k.cell} className="flex items-center justify-center" style={{ gridColumn: (k.cell % size) + 1, gridRow: Math.floor(k.cell / size) + 1 }}>
            <span className={`whitespace-nowrap rounded-full bg-[var(--greek-blue)] px-1 py-0.5 font-bold text-white sm:px-1.5 sm:py-1 ${size > 5 ? "text-[9px] sm:text-sm" : "text-[11px] sm:text-sm"}`}><Tex>{k.label}</Tex></span>
          </div>
        ))}
      </div>
    </div>
  );
}
