import type { ContentKind } from "@/components/admin/content/contentKinds";

/** Vrai si un dossier ou un élément du dossier affiché porte déjà ce nom
 * (comparaison sans casse ni espaces de bord). `ignoreFolderId` / `ignoreItemId` :
 * l'élément en cours de modification ne compte pas comme un doublon de lui-même. */
export function hasNameConflict(
  name: string,
  opts: {
    folders: { id: number; name: string }[];
    items: { id: string; title: string }[];
    ignoreFolderId?: number;
    ignoreItemId?: string;
  },
): boolean {
  const norm = name.trim().toLowerCase();
  const folderConflict = opts.folders.some(
    (f) => f.id !== opts.ignoreFolderId && f.name.trim().toLowerCase() === norm,
  );
  const itemConflict = opts.items.some(
    (i) => i.id !== opts.ignoreItemId && i.title.trim().toLowerCase() === norm,
  );
  return folderConflict || itemConflict;
}

export const nameConflictMessage = (kind: ContentKind) =>
  `Un dossier ou un ${kind.noun} porte déjà ce nom à cet emplacement.`;
