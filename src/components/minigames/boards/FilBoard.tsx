"use client";

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import Tex from "@/components/mentalMath/Tex";
import type { FilPuzzle } from "@/lib/minigames/puzzles/fil";
import { neighbours } from "@/lib/minigames/puzzles/random";
import { BOARD, cellAt, gridStyle } from "./grid";

/** Le fil suit le doigt : il avance vers une case voisine libre et recule en revenant sur ses pas. */
export default function FilBoard({ puzzle, value, onChange }: { puzzle: FilPuzzle; value: number[]; onChange?: (path: number[]) => void }) {
  const { size, marks } = puzzle;
  const drawing = useRef(false);
  // Le pointeur va plus vite que l'affichage : on part toujours du dernier fil calculé.
  const path = useRef(value);
  useEffect(() => { path.current = value; }, [value]);

  const visit = (cell: number) => {
    const now = path.current;
    const at = now.indexOf(cell);
    let next: number[] | null = null;
    if (at >= 0) next = at === now.length - 1 ? null : now.slice(0, at + 1);
    else if (!now.length) next = cell === marks[0].cell ? [cell] : null;
    else if (neighbours(now[now.length - 1], size).includes(cell)) next = [...now, cell];
    if (next) { path.current = next; onChange?.(next); }
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(e, size);
    if (drawing.current && cell !== null) visit(cell);
  };
  const keys = (e: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -size, ArrowDown: size };
    const now = path.current;
    if (e.key === "Backspace") { e.preventDefault(); onChange?.(now.slice(0, -1)); return; }
    if (!(e.key in step)) return;
    e.preventDefault();
    if (!now.length) { onChange?.([marks[0].cell]); return; }
    const target = now[now.length - 1] + step[e.key];
    if (neighbours(now[now.length - 1], size).includes(target)) visit(target);
  };

  const center = (cell: number) => `${(cell % size) + 0.5},${Math.floor(cell / size) + 0.5}`;
  return (
    <div
      className={`${BOARD} border-2 border-[var(--greek-gold)]`}
      role="application"
      aria-label="Grille du fil : flèches pour avancer, effacement pour reculer"
      tabIndex={onChange ? 0 : -1}
      onKeyDown={onChange ? keys : undefined}
      onPointerDown={onChange ? (e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); } : undefined}
      onPointerMove={move}
      onPointerUp={() => { drawing.current = false; }}
      onPointerCancel={() => { drawing.current = false; }}
    >
      <div className="grid h-full" style={gridStyle(size)}>
        {Array.from({ length: size * size }, (_, i) => (
          <div key={i} className={`border border-[rgba(197,161,72,0.25)] ${value.includes(i) ? "bg-[rgba(197,161,72,0.18)]" : ""}`} />
        ))}
      </div>
      <svg viewBox={`0 0 ${size} ${size}`} className="pointer-events-none absolute inset-0 h-full w-full">
        {value.length > 0 && (
          <polyline points={value.map(center).join(" ") + (value.length === 1 ? ` ${center(value[0])}` : "")} fill="none" stroke="var(--greek-gold)" strokeWidth={0.34} strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid" style={gridStyle(size)}>
        {marks.map((m, i) => (
          <div key={m.cell} className="flex items-center justify-center" style={{ gridColumn: (m.cell % size) + 1, gridRow: Math.floor(m.cell / size) + 1 }}>
            <span className={`flex h-[78%] min-w-[78%] items-center justify-center whitespace-nowrap rounded-full bg-[var(--greek-blue)] px-1 font-bold text-white ${size > 5 ? "text-[9px] sm:text-xs" : "text-[11px] sm:text-sm"} ${i === 0 && !value.length ? "ring-4 ring-[var(--greek-gold)]" : ""}`}>
              <Tex>{m.label}</Tex>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
