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

/** Premier titre libre : « Titre », puis « Titre (2) »… ; pour une copie : « Titre (copie) », puis « Titre (copie 2) »… */
export function freeTitle(title: string, items: { title: string }[], copy = false): string {
  const taken = new Set(items.map((i) => i.title.trim().toLowerCase()));
  let candidate = copy ? `${title} (copie)` : title;
  for (let n = 2; taken.has(candidate.trim().toLowerCase()); n++) candidate = `${title} (${copy ? "copie " : ""}${n})`;
  return candidate;
}
