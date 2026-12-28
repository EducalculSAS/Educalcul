"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ForumInitial, ForumListQuery, ForumPostSummary } from "@/lib/forumTypes";
import { forumApi } from "./forumApi";

const keyOf = (q: ForumListQuery) => JSON.stringify([q.categoryId, q.q, q.filter, q.sort]);
type Page = ForumListQuery & { key: string; items: ForumPostSummary[]; hasMore: boolean };

/** Liste des sujets : l'ancienne reste à l'écran pendant la relecture, les filtres déjà vus reviennent tout de suite. */
export function useForumList({ categoryId, q, filter, sort }: ForumListQuery, enabled: boolean, initial: ForumInitial["list"]) {
  const key = keyOf({ categoryId, q, filter, sort });
  const cache = useRef(new Map<string, Page>());
  const latest = useRef(0);
  const [page, setPage] = useState<Page | null>(() => initial && { key: keyOf(initial), ...initial });
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  // Sujets en cours de suppression : masqués même si le serveur les renvoie encore.
  const [hidden, setHidden] = useState<Set<number>>(new Set());

  const reload = useCallback(() => {
    const turn = ++latest.current;
    setError(null);
    const known = cache.current.get(key);
    if (known) setPage(known);
    forumApi
      .list({ category: categoryId, q, filter, sort })
      .then((r) => {
        const next: Page = { key, categoryId, q, filter, sort, items: r.items, hasMore: r.hasMore };
        cache.current.set(key, next);
        if (turn === latest.current) setPage(next);
      })
      .catch((e: Error) => turn === latest.current && setError(e.message));
  }, [key, categoryId, q, filter, sort]);

  useEffect(() => {
    if (enabled) reload();
  }, [reload, enabled]);

  const loadMore = async () => {
    if (!page || page.key !== key) return;
    setLoadingMore(true);
    try {
      const r = await forumApi.list({ category: categoryId, q, filter, sort, offset: page.items.length });
      const next = { ...page, items: [...page.items, ...r.items.filter((i) => !page.items.some((p) => p.id === i.id))], hasMore: r.hasMore };
      cache.current.set(key, next);
      setPage((shown) => (shown?.key === key ? next : shown));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    page,
    items: page?.items.filter((p) => !hidden.has(p.id)) ?? [],
    /** La liste à l'écran est encore celle du filtre précédent. */
    stale: page?.key !== key,
    error,
    loadingMore,
    reload,
    loadMore,
    hide: (id: number) => setHidden((h) => new Set(h).add(id)),
    unhide: (id: number) => setHidden((h) => new Set([...h].filter((x) => x !== id))),
  };
}
