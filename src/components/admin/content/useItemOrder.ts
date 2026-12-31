import { invalidateAdminCache } from "@/lib/adminCache";
import type { ContentKind } from "@/components/admin/content/contentKinds";

/** Réordonner les éléments d'un dossier avec les flèches : l'ordre affiché ici
 * est exactement celui que verra l'élève. Mise à jour optimiste, annulée si
 * l'enregistrement échoue. À n'autoriser que sans recherche ni filtre
 * (déplacer dans une liste partielle n'aurait pas de sens).
 * `orderField` : colonne de rang (`chapter_order` pour les cours, `display_order` sinon). */
export function useItemOrder<T extends { id: string }>(
  kind: ContentKind,
  opts: {
    items: T[];
    setItems: React.Dispatch<React.SetStateAction<T[]>>;
    compare: (a: T, b: T) => number;
    orderField: "chapter_order" | "display_order";
  },
) {
  const { items, setItems, compare, orderField } = opts;
  return async (itemId: string, direction: -1 | 1) => {
    const ordered = [...items].sort(compare);
    const index = ordered.findIndex((x) => x.id === itemId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    const renumbered = ordered.map((x, i) => ({ ...x, [orderField]: (i + 1) * 10 }));
    const previous = items;
    setItems(renumbered);
    const res = await fetch(kind.reorderPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: renumbered.map((x) => x.id) }),
    }).catch(() => null);
    if (res?.ok) invalidateAdminCache(kind.cachePrefix);
    else {
      setItems(previous);
      alert("L'ordre n'a pas pu être enregistré.");
    }
  };
}
