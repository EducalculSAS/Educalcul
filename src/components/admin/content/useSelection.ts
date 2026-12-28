import { useState } from "react";

const NONE: ReadonlySet<string> = new Set();

/** Fiches cochées du dossier ouvert. Seules celles affichées (`visible`) comptent : une fiche cachée par un filtre n'est jamais touchée. */
export function useSelection<T extends { id: string }>(folderId: number | null, visible: T[]) {
  const [state, setState] = useState({ folderId, ids: NONE });
  if (state.folderId !== folderId) setState({ folderId, ids: NONE });
  const ids = state.folderId === folderId ? state.ids : NONE;
  const set = (next: Iterable<string>) => setState({ folderId, ids: new Set(next) });
  const selected = visible.filter((x) => ids.has(String(x.id)));

  return {
    selected,
    allSelected: visible.length > 0 && selected.length === visible.length,
    has: (id: string) => ids.has(String(id)),
    toggle: (id: string) => {
      const next = new Set(ids);
      if (!next.delete(String(id))) next.add(String(id));
      set(next);
    },
    selectAll: () => set(visible.map((x) => String(x.id))),
    clear: () => set([]),
    set,
  };
}

export type Selection = ReturnType<typeof useSelection<{ id: string }>>;
