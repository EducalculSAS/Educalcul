/** Règles communes au navigateur et au serveur pour les actions sur plusieurs contenus (dossier supprimé, sélection). */

/** Plafond d'une action en masse : au-delà, la requête serait trop longue. */
export const BULK_MAX = 500;

export const isPublishedStatus = (status: unknown) => status === "published" || status === "active";

export interface DeletionSummary {
  total: number;
  published: number;
  /** Les premiers titres seulement. */
  titles: string[];
  subfolders: number;
}

export function summarizeItems(items: { title: string | null; status: string | null }[], subfolders = 0): DeletionSummary {
  return {
    total: items.length,
    published: items.filter((i) => isPublishedStatus(i.status)).length,
    titles: items.slice(0, 5).map((i) => i.title || "Sans titre"),
    subfolders,
  };
}

/** Le dossier et tous ses descendants (le dossier demandé en premier). */
export function subtreeIds(folders: { id: number; parent_id: number | null }[], rootId: number): number[] {
  const ids = new Set([rootId]);
  for (const id of ids) {
    for (const f of folders) if (f.parent_id === id) ids.add(f.id);
  }
  return [...ids];
}
