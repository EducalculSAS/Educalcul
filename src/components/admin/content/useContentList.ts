import { useState, useEffect, useRef } from "react";
import { listFolders, type ContentFolder } from "@/lib/contentFoldersClient";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/adminCache";
import { useConfirm } from "@/components/ConfirmDialog";
import { errMessage } from "@/lib/safeError";
import type { ContentKind } from "@/components/admin/content/contentKinds";

const sameData = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

interface Listing<T> { items: T[]; allFolders: ContentFolder[] }

/** Liste des contenus du dossier courant : chargement (avec cache admin),
 * rafraîchissement automatique, contenu complet à la demande et mise à la
 * corbeille. Le dossier racine + les éléments arrivent déjà chargés du
 * serveur ; le premier chargement client est donc sauté si les filtres sont
 * ceux par défaut.
 *
 * - `apiFilters` : paramètres de requête (hors `folder`), ignorés quand ils valent « all » ;
 * - `cacheKeyParts` : valeurs de filtres ajoutées à la clé du cache ;
 * - `skipFirstFetch` : vrai quand les filtres sont ceux par défaut ;
 * - `filterDeps` : valeurs de filtres qui relancent le chargement. */
export function useContentList<T extends { id: string; folder_id: number | null; content_json: unknown[] | null }>(
  kind: ContentKind,
  opts: {
    initialItems: T[];
    currentFolderId: number | null;
    setAllFolders: React.Dispatch<React.SetStateAction<ContentFolder[]>>;
    apiFilters: Record<string, string>;
    cacheKeyParts: string[];
    skipFirstFetch: boolean;
    filterDeps: unknown[];
  },
) {
  const { currentFolderId, setAllFolders } = opts;
  const confirm = useConfirm();
  const [items, setItems] = useState<T[]>(opts.initialItems);
  const [loading, setLoading] = useState(false);
  const isFirstContentsFetch = useRef(true);

  const cacheKey = (folderId: number | null) => `${kind.cachePrefix}${folderId}:${opts.cacheKeyParts.join(":")}`;
  /** Numéro de la dernière lecture : une réponse arrivée trop tard (dossier déjà quitté, contenu modifié depuis) est ignorée. */
  const lastRead = useRef(0);

  // Seul le contenu du dossier demandé est lu ; la liste des dossiers porte déjà le nombre d'éléments de chacun.
  async function read(folderId: number | null): Promise<Listing<T>> {
    let url = `${kind.apiPath}?folder=${folderId ?? "root"}`;
    for (const [key, value] of Object.entries(opts.apiFilters)) {
      if (value !== "all") url += `&${key}=${value}`;
    }
    const [allFolders, response] = await Promise.all([listFolders(kind.folderType), fetch(url)]);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to fetch contents");
    return { items: data as T[], allFolders };
  }

  /** Relit le dossier affiché sans rien effacer à l'écran. */
  async function refresh() {
    const turn = ++lastRead.current;
    try {
      const fresh = await read(currentFolderId);
      if (turn !== lastRead.current) return;
      // Rien de nouveau (cas de presque toutes les relectures) : la page n'est pas redessinée.
      setAllFolders((shown) => (sameData(shown, fresh.allFolders) ? shown : fresh.allFolders));
      setItems((shown) => (sameData(shown, fresh.items) ? shown : fresh.items));
      setAdminCache(cacheKey(currentFolderId), fresh);
    } catch (error: unknown) {
      console.error("Error fetching contents:", errMessage(error) || error);
    } finally {
      if (turn === lastRead.current) setLoading(false);
    }
  }

  /** Après une modification : oublie tout ce qui était en mémoire, puis relit en silence. */
  const reload = () => {
    invalidateAdminCache(kind.cachePrefix);
    void refresh();
  };

  /** Lit un dossier d'avance (souris dessus, doigt posé) : il s'ouvre alors sans attente. */
  const prefetchFolder = (folderId: number) => {
    const key = cacheKey(folderId);
    if (getAdminCache(key)) return;
    read(folderId).then((fresh) => setAdminCache(key, fresh)).catch(() => {});
  };

  /** Montre tout de suite l'élément que le serveur vient d'enregistrer (créé, modifié ou changé de dossier). */
  const showSaved = (saved: T) => {
    setItems((all) => {
      const known = all.find((x) => x.id === saved.id);
      if ((saved.folder_id ?? null) !== currentFolderId) return all.filter((x) => x.id !== saved.id);
      return known ? all.map((x) => (x.id === saved.id ? { ...x, ...saved } : x)) : [...all, saved];
    });
    reload();
  };

  useEffect(() => {
    // Le serveur a déjà prérécupéré le dossier affiché (lu dans le même
    // cookie) avec les filtres par défaut : inutile de refaire la même
    // requête au montage.
    if (isFirstContentsFetch.current) {
      isFirstContentsFetch.current = false;
      if (opts.skipFirstFetch) return;
    }
    // Dossier déjà vu : affiché aussitôt, puis vérifié en silence. Sinon l'ancienne liste ne doit pas rester à l'écran.
    const cached = getAdminCache<Listing<T>>(cacheKey(currentFolderId));
    setItems(cached?.items ?? []);
    setLoading(!cached);
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolderId, ...opts.filterDeps]);

  // Contenu créé ou modifié ailleurs (autre onglet, autre appareil) : relu au retour sur l'onglet, puis toutes les 20 s.
  useEffect(() => {
    const whenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", whenVisible);
    const interval = setInterval(whenVisible, 20_000);
    return () => {
      document.removeEventListener("visibilitychange", whenVisible);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolderId, ...opts.filterDeps]);

  // La liste ne charge pas content_json (trop volumineux pour un aperçu de
  // carte) : on le récupère à la demande, seulement quand une action a besoin
  // du contenu complet (édition, aperçu, duplication).
  const getFullItem = async (item: T): Promise<T> => {
    if (item.content_json) return item;
    const res = await fetch(`${kind.apiPath}?id=${item.id}`);
    const full = await res.json();
    if (!res.ok) return item;
    const merge = (x: T): T => (x.id === item.id ? { ...x, content_json: full.content_json ?? [] } : x);
    setItems((all) => all.map(merge));
    return { ...item, content_json: full.content_json ?? [] };
  };

  /** Retire un élément de l'écran sans attendre le serveur (suppression, changement de dossier). */
  const hideItem = (id: string) => setItems((all) => all.filter((x) => x.id !== id));

  /** Modifie la liste avant la réponse du serveur ; rend de quoi revenir en arrière. */
  const change = (next: (all: T[]) => T[]) => {
    const before = items;
    lastRead.current++;
    setItems(next);
    return () => setItems(before);
  };

  /** Met un élément à la corbeille (après confirmation), puis le retire de la liste. */
  const trashItem = async (id: string, confirmMessage: string) => {
    if (
      !(await confirm(confirmMessage, {
        title: "Mettre à la corbeille ?",
        confirmLabel: "Mettre à la corbeille",
      }))
    )
      return;

    const undo = change((all) => all.filter((x) => x.id !== id));
    const response = await fetch(`${kind.apiPath}?id=${id}`, { method: "DELETE" }).catch(() => null);
    if (!response?.ok) {
      undo();
      const result = await response?.json().catch(() => null);
      alert(result?.error || "Erreur lors de la suppression");
      return;
    }
    reload();
  };

  return { items, setItems, change, hideItem, loading, reload, showSaved, prefetchFolder, getFullItem, trashItem };
}
