import { normalizeLevelValue, SCHOOL_LEVELS } from "@/lib/constants";
import type { ContentFolder } from "@/lib/contentFoldersClient";
import { compareFolderOrder } from "@/lib/contentOrder";

export type TreeRow = { folder: ContentFolder; depth: number; hasChildren: boolean; open: boolean };

const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();

/** Rang scolaire d'un dossier de la racine (CP avant CE1) ; les autres dossiers passent après. */
function levelRank(f: ContentFolder): number {
  for (const value of [f.name, f.grade_level]) {
    const rank = SCHOOL_LEVELS.findIndex((l) => l.value === normalizeLevelValue(value));
    if (rank >= 0) return rank;
  }
  return SCHOOL_LEVELS.length;
}

/** Lignes visibles de l'arbre, de haut en bas. Une recherche ne garde que les dossiers trouvés et leurs parents, dépliés. */
export function folderTreeRows(folders: ContentFolder[], expanded: ReadonlySet<number>, search: string): TreeRow[] {
  const children = new Map<number | null, ContentFolder[]>();
  for (const f of folders) children.set(f.parent_id, [...(children.get(f.parent_id) ?? []), f]);
  const query = plain(search);

  const walk = (parentId: number | null, depth: number): TreeRow[] =>
    [...(children.get(parentId) ?? [])]
      .sort((a, b) => (depth === 0 ? levelRank(a) - levelRank(b) : 0) || compareFolderOrder(a, b))
      .flatMap((folder) => {
        const hasChildren = children.has(folder.id);
        const open = hasChildren && (!!query || expanded.has(folder.id));
        const below = open ? walk(folder.id, depth + 1) : [];
        if (query && below.length === 0 && !plain(folder.name).includes(query)) return [];
        // Pendant une recherche, un dossier trouvé sans enfant trouvé reste fermé.
        return [{ folder, depth, hasChildren, open: open && below.length > 0 }, ...below];
      });

  return walk(null, 0);
}
