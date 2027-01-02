import { label, type Band } from "./labels";
import { between, neighbours, shuffle, type Rand } from "./random";

/** Le Fil d'Ariane : un seul trait passe par toutes les cases, en visitant les calculs du plus petit au plus grand. */
export interface FilPuzzle {
  size: number;
  /** Dans l'ordre à suivre : le trait part de la première et finit sur la dernière. */
  marks: { cell: number; label: string }[];
}

/** Un chemin au hasard qui remplit la grille : un serpent dont on retourne les bouts des milliers de fois. */
function randomPath(size: number, rand: Rand): number[] {
  let path = Array.from({ length: size * size }, (_, i) => {
    const r = Math.floor(i / size), c = i % size;
    return r * size + (r % 2 ? size - 1 - c : c);
  });
  for (let i = 0; i < size * size * 40; i++) {
    if (rand() < 0.5) path.reverse();
    const end = path[path.length - 1];
    const options = neighbours(end, size).filter((n) => n !== path[path.length - 2]);
    const at = path.indexOf(options[between(rand, 0, options.length - 1)]);
    path = path.slice(0, at + 1).concat(path.slice(at + 1).reverse());
  }
  return path;
}

export function generateFil(size: number, band: Band, rand: Rand) {
  const path = randomPath(size, rand);
  const count = size + 2;
  // Repères étalés le long du chemin : départ, arrivée, et un au hasard dans chaque tronçon.
  const step = (path.length - 1) / (count - 1);
  const at = Array.from({ length: count }, (_, i) =>
    i === 0 ? 0 : i === count - 1 ? path.length - 1 : Math.round(i * step + (rand() - 0.5) * step * 0.6));
  const top = band === "primaire" ? 20 : band === "college" ? 40 : 60;
  const values = shuffle(rand, Array.from({ length: top }, (_, i) => i + 2)).slice(0, count).sort((a, b) => a - b);
  const puzzle: FilPuzzle = { size, marks: at.map((i, k) => ({ cell: path[i], label: label(values[k], band, rand) })) };
  return { puzzle, solution: path };
}

export function checkFil({ size, marks }: FilPuzzle, path: unknown): boolean {
  if (!Array.isArray(path) || path.length !== size * size || new Set(path).size !== path.length) return false;
  if (!path.every((c, i) => Number.isInteger(c) && c >= 0 && c < size * size && (i === 0 || neighbours(path[i - 1], size).includes(c)))) return false;
  const order = marks.map((m) => path.indexOf(m.cell));
  return order[0] === 0 && order[order.length - 1] === path.length - 1 && order.every((p, i) => i === 0 || p > order[i - 1]);
}
