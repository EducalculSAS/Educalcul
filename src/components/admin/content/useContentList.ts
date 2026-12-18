import { useState, useEffect, useRef } from "react";
import { listFolders, type ContentFolder } from "@/lib/contentFoldersClient";
import { getAdminCache, setAdminCache, invalidateAdminCache } from "@/lib/adminCache";
import { useContentGenerations } from "@/contexts/ContentGenerationsContext";
import { useConfirm } from "@/components/ConfirmDialog";
import { errMessage } from "@/lib/safeError";
import type { ContentKind } from "@/components/admin/content/contentKinds";

/** Liste des contenus du dossier courant : chargement (avec cache admin),
 * rafraîchissement automatique, contenu complet à la demande et mise à la
 * corbeille. Le dossier racine + les éléments arrivent déjà chargés du
 * serveur ; le premier chargement client est donc sauté si les filtres sont
 * ceux par défaut.
 *
 * - `apiFilters` : paramètres de requête (hors `folder`), ignorés quand ils valent « all » ;
 * - `cacheKeyParts` : valeurs de filtres ajoutées à la clé du cache ;
 * - `postFilter` : filtre appliqué côté client aux éléments reçus ;
 * - `skipFirstFetch` : vrai quand les filtres sont ceux par défaut ;
 * - `filterDeps` : valeurs de filtres qui relancent le chargement. */
export function useContentList<T extends { id: string; content_json: unknown[] | null }>(
  kind: ContentKind,
  opts: {
    initialItems: T[];
    currentFolderId: number | null;
    setAllFolders: React.Dispatch<React.SetStateAction<ContentFolder[]>>;
    apiFilters: Record<string, string>;
    cacheKeyParts: string[];
    postFilter?: (items: T[]) => T[];
    skipFirstFetch: boolean;
    filterDeps: unknown[];
  },
) {
  const { currentFolderId, setAllFolders } = opts;
  const confirm = useConfirm();
  const { onContentCreated } = useContentGenerations();
  const [items, setItems] = useState<T[]>(opts.initialItems);
  const [loading, setLoading] = useState(false);
  const isFirstContentsFetch = useRef(true);

  // Fetch folders and items for the current directory
  async function fetchContents(silent = false) {
    const cacheKey = `${kind.cachePrefix}${currentFolderId}:${opts.cacheKeyParts.join(":")}`;
    const cached = getAdminCache<{ items: T[]; allFolders: ContentFolder[] }>(cacheKey);
    if (!silent) {
      if (cached) {
        // Affiche instantanément la dernière version connue — pas d'écran de
        // chargement — pendant qu'une requête fraîche part en arrière-plan.
        setItems(cached.items);
        setAllFolders(cached.allFolders);
        setLoading(false);
      } else {
        // Pas encore en cache : la liste de l'ancien dossier ne doit pas rester
        // affichée ; les sous-dossiers, déjà connus, restent.
        setItems([]);
        setLoading(true);
      }
    }
    try {
      // Seul le contenu du dossier COURANT est demandé (paramètre `folder`,
      // filtré côté base) ; la liste des dossiers porte déjà le nombre
      // d'éléments de chacun. Les deux partent en parallèle.
      let url = `${kind.apiPath}?folder=${currentFolderId ?? "root"}`;
      for (const [key, value] of Object.entries(opts.apiFilters)) {
        if (value !== "all") url += `&${key}=${value}`;
      }
      const [freshFolders, response] = await Promise.all([listFolders(kind.folderType), fetch(url)]);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to fetch contents");

      let fresh = data as T[];
      if (opts.postFilter) fresh = opts.postFilter(fresh);
      setAllFolders(freshFolders);
      setItems(fresh);
      setAdminCache(cacheKey, { items: fresh, allFolders: freshFolders });
    } catch (error: unknown) {
      console.error("Error fetching contents:", errMessage(error) || error);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  /** Vide le cache de ce type de contenu puis recharge la liste. */
  const reload = (silent = false) => {
    invalidateAdminCache(kind.cachePrefix);
    fetchContents(silent);
  };

  // Une génération lancée depuis cette page (ou une autre, ou avant un
  // rechargement) rafraîchit la liste dès qu'elle aboutit à un contenu créé.
  useEffect(() => {
    return onContentCreated(kind.folderType, () => reload(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onContentCreated]);

  useEffect(() => {
    // Le serveur a déjà prérécupéré le dossier affiché (lu dans le même
    // cookie) avec les filtres par défaut : inutile de refaire la même
    // requête au montage.
    if (isFirstContentsFetch.current) {
      isFirstContentsFetch.current = false;
      if (opts.skipFirstFetch) return;
    }
    fetchContents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolderId, ...opts.filterDeps]);

  // Contenu créé/modifié ailleurs (autre onglet, autre appareil) : on
  // rafraîchit silencieusement (sans spinner) quand l'onglet redevient actif,
  // et périodiquement en arrière-plan tant qu'il l'est déjà.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") fetchContents(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") fetchContents(true);
    }, 60000); // 60 s : assez pour voir un contenu ajouté ailleurs, sans recharger sans arrêt
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolderId, ...opts.filterDeps]);

  // La liste ne charge pas content_json (trop volumineux pour un aperçu de
  // carte) : on le récupère à la demande, seulement quand une action a besoin
  // du contenu complet (édition, aperçu, export).
  const getFullItem = async (item: T): Promise<T> => {
    if (item.content_json) return item;
    const res = await fetch(`${kind.apiPath}?id=${item.id}`);
    const full = await res.json();
    if (!res.ok) return item;
    const merge = (x: T): T => (x.id === item.id ? { ...x, content_json: full.content_json ?? [] } : x);
    setItems((all) => all.map(merge));
    return { ...item, content_json: full.content_json ?? [] };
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

    try {
      const response = await fetch(`${kind.apiPath}?id=${id}`, { method: "DELETE" });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Erreur lors de la suppression");
      }

      setItems(items.filter((x) => x.id !== id));
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Erreur lors de la suppression";
      alert(errorMessage);
    }
  };

  return { items, setItems, loading, fetchContents, reload, getFullItem, trashItem };
}
