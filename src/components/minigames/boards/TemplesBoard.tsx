"use client";

import type { KeyboardEvent } from "react";
import Tex from "@/components/mentalMath/Tex";
import { cageHolds, type TemplesPuzzle } from "@/lib/minigames/puzzles/temples";
import { BOARD, gridStyle } from "./grid";

const WALL = "3px solid var(--puzzle-wall, var(--greek-blue))";
const LINE = "1px solid rgba(197,161,72,0.35)";

/** Toucher une case fait défiler les chiffres : aucun clavier ni bouton à côté de la grille. */
export default function TemplesBoard({ puzzle, value, onChange }: { puzzle: TemplesPuzzle; value: number[]; onChange?: (grid: number[]) => void }) {
  const { size, cages } = puzzle;
  const cageOf = new Map(cages.flatMap((cage) => cage.cells.map((c) => [c, cage] as const)));

  const set = (cell: number, n: number) => onChange?.(value.map((v, i) => (i === cell ? n : v)));
  const keys = (cell: number) => (e: KeyboardEvent) => {
    const n = Number(e.key);
    if (n >= 1 && n <= size) set(cell, n);
    else if (e.key === "Backspace" || e.key === "0") set(cell, 0);
    else if (e.key === "Enter" || e.key === " ") set(cell, (value[cell] + 1) % (size + 1));
    else return;
    e.preventDefault();
  };
  const repeated = (cell: number) => value[cell] > 0 && value.some((v, i) => i !== cell && v === value[cell]
    && (Math.floor(i / size) === Math.floor(cell / size) || i % size === cell % size));

  return (
    <div className={BOARD} style={{ border: WALL }}>
      <div className="grid h-full" style={gridStyle(size)} role="grid" aria-label="Grille des temples">
        {value.map((v, cell) => {
          const cage = cageOf.get(cell)!;
          const done = cageHolds(cage, cage.cells.map((c) => value[c]));
          const other = (next: number) => cageOf.get(next) !== cage;
          return (
            <div
              key={cell}
              role="gridcell"
              tabIndex={onChange ? 0 : -1}
              aria-label={`Ligne ${Math.floor(cell / size) + 1}, colonne ${(cell % size) + 1}, ${v || "vide"}. Temple ${cage.target} ${cage.op}`}
              onClick={() => set(cell, (v + 1) % (size + 1))}
              onKeyDown={keys(cell)}
              className={`relative flex cursor-pointer items-center justify-center pt-2 font-bold tabular-nums ${size > 5 ? "text-xl" : "text-2xl sm:text-3xl"} ${done ? "bg-green-50" : ""} ${repeated(cell) ? "text-red-600" : "text-[var(--greek-blue)]"}`}
              style={{
                borderRight: cell % size === size - 1 ? undefined : other(cell + 1) ? WALL : LINE,
                borderBottom: cell >= size * (size - 1) ? undefined : other(cell + size) ? WALL : LINE,
              }}
            >
              {cage.cells[0] === cell && <span className="absolute left-1 top-0.5 text-[11px] font-bold text-[var(--greek-gold-text)] sm:text-xs"><Tex>{`${cage.target}${cage.op}`}</Tex></span>}
              {v ? <Tex>{String(v)}</Tex> : ""}
            </div>
          );
        })}
      </div>
    </div>
  );
}
