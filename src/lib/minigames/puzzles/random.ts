/** Hasard rejouable : la même graine redonne la même grille à tous les élèves du jour. */
export type Rand = () => number;

export function seededRand(seed: string): Rand {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const between = (rand: Rand, min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

export function shuffle<T>(rand: Rand, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = between(rand, 0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Cases voisines (pas en diagonale) d'une grille carrée numérotée ligne par ligne. */
export function neighbours(cell: number, size: number): number[] {
  const r = Math.floor(cell / size), c = cell % size;
  const out: number[] = [];
  if (r > 0) out.push(cell - size);
  if (r < size - 1) out.push(cell + size);
  if (c > 0) out.push(cell - 1);
  if (c < size - 1) out.push(cell + 1);
  return out;
}
