import type { Band } from "./labels";
import { between, neighbours, shuffle, type Rand } from "./random";

/** Les Temples : chiffres de 1 à N sans répétition par ligne ni colonne ; chaque zone donne son résultat avec son opération. */
export type Op = "" | "+" | "−" | "×" | "÷";
export interface Cage {
  cells: number[];
  op: Op;
  target: number;
}
export interface TemplesPuzzle {
  size: number;
  cages: Cage[];
}

function opFor(values: number[], band: Band, rand: Rand): { op: Op; target: number } {
  if (values.length === 1) return { op: "", target: values[0] };
  const sum = values.reduce((a, b) => a + b, 0);
  const choices: { op: Op; target: number }[] = [{ op: "+", target: sum }];
  const [hi, lo] = [...values].sort((a, b) => b - a);
  if (values.length === 2) choices.push({ op: "−", target: hi - lo });
  if (band !== "primaire") {
    choices.push({ op: "×", target: values.reduce((a, b) => a * b, 1) });
    if (values.length === 2 && hi % lo === 0) choices.push({ op: "÷", target: hi / lo });
  }
  return choices[between(rand, 0, choices.length - 1)];
}

export function generateTemples(size: number, band: Band, rand: Rand) {
  // Un carré latin : le carré décalé, lignes, colonnes et chiffres mélangés.
  const order = () => shuffle(rand, Array.from({ length: size }, (_, i) => i));
  const rows = order(), cols = order(), digits = order();
  const solution = rows.flatMap((r) => cols.map((c) => digits[(r + c) % size] + 1));

  const free = new Set(solution.map((_, i) => i));
  const cages: Cage[] = [];
  for (const start of shuffle(rand, [...free])) {
    if (!free.delete(start)) continue;
    const cells = [start];
    const wanted = rand() < 0.65 ? 2 : 3;
    while (cells.length < wanted) {
      const next = shuffle(rand, cells.flatMap((c) => neighbours(c, size)).filter((c) => free.has(c)))[0];
      if (next === undefined) break;
      free.delete(next);
      cells.push(next);
    }
    cells.sort((a, b) => a - b);
    cages.push({ cells, ...opFor(cells.map((c) => solution[c]), band, rand) });
  }
  return { puzzle: { size, cages } satisfies TemplesPuzzle, solution };
}

export function cageHolds({ op, target }: Cage, values: number[]): boolean {
  if (values.some((v) => !v)) return false;
  const [hi, lo] = [...values].sort((a, b) => b - a);
  if (op === "+") return values.reduce((a, b) => a + b, 0) === target;
  if (op === "×") return values.reduce((a, b) => a * b, 1) === target;
  if (op === "−") return hi - lo === target;
  if (op === "÷") return hi / lo === target;
  return values[0] === target;
}

export function checkTemples({ size, cages }: TemplesPuzzle, grid: unknown): boolean {
  if (!Array.isArray(grid) || grid.length !== size * size) return false;
  if (!grid.every((v) => Number.isInteger(v) && v >= 1 && v <= size)) return false;
  for (let i = 0; i < size; i++) {
    if (new Set(grid.slice(i * size, (i + 1) * size)).size !== size) return false;
    if (new Set(Array.from({ length: size }, (_, r) => grid[r * size + i])).size !== size) return false;
  }
  return cages.every((cage) => cageHolds(cage, cage.cells.map((c) => grid[c] as number)));
}
