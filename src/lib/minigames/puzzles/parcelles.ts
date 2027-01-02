import { label, type Band } from "./labels";
import { between, type Rand } from "./random";

/** Les Parcelles : découper le terrain en rectangles, chacun autour d'un seul nombre égal à son aire. */
export interface Rect {
  r: number;
  c: number;
  w: number;
  h: number;
}
export interface ParcellesPuzzle {
  size: number;
  clues: { cell: number; area: number; label: string }[];
}

export const rectCells = ({ r, c, w, h }: Rect, size: number) =>
  Array.from({ length: w * h }, (_, i) => (r + Math.floor(i / w)) * size + c + (i % w));

/** Coupe un rectangle en deux tant qu'il est trop grand ; aucune parcelle d'une seule case. */
function split(rect: Rect, max: number, rand: Rand): Rect[] {
  const area = rect.w * rect.h;
  const cuts: [Rect, Rect][] = [];
  for (let k = 1; k < rect.w; k++) cuts.push([{ ...rect, w: k }, { ...rect, c: rect.c + k, w: rect.w - k }]);
  for (let k = 1; k < rect.h; k++) cuts.push([{ ...rect, h: k }, { ...rect, r: rect.r + k, h: rect.h - k }]);
  const usable = cuts.filter(([a, b]) => a.w * a.h >= 2 && b.w * b.h >= 2);
  if (!usable.length || (area <= max && rand() < 0.55)) return [rect];
  const [a, b] = usable[between(rand, 0, usable.length - 1)];
  return [...split(a, max, rand), ...split(b, max, rand)];
}

export function generateParcelles(size: number, band: Band, rand: Rand) {
  const solution = split({ r: 0, c: 0, w: size, h: size }, size + 1, rand);
  const clues = solution.map((rect) => {
    const cells = rectCells(rect, size);
    return { cell: cells[between(rand, 0, cells.length - 1)], area: cells.length, label: label(cells.length, band, rand) };
  });
  return { puzzle: { size, clues } satisfies ParcellesPuzzle, solution };
}

export function checkParcelles({ size, clues }: ParcellesPuzzle, rects: unknown): boolean {
  if (!Array.isArray(rects) || rects.length !== clues.length) return false;
  const used = new Set<number>();
  for (const rect of rects as Rect[]) {
    const { r, c, w, h } = rect ?? {};
    if (![r, c, w, h].every(Number.isInteger) || r < 0 || c < 0 || w < 1 || h < 1 || r + h > size || c + w > size) return false;
    const cells = rectCells(rect, size);
    const inside = clues.filter((k) => cells.includes(k.cell));
    if (inside.length !== 1 || inside[0].area !== cells.length || cells.some((x) => used.has(x))) return false;
    cells.forEach((x) => used.add(x));
  }
  return used.size === size * size;
}

/** La parcelle contient un seul nombre, égal à son nombre de cases. */
export function rectOk(rect: Rect, { size, clues }: ParcellesPuzzle): boolean {
  const cells = rectCells(rect, size);
  const inside = clues.filter((k) => cells.includes(k.cell));
  return inside.length === 1 && inside[0].area === cells.length;
}
