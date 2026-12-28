"use client";

import { useSyncExternalStore } from "react";

// Les graphiques de fonctions ont besoin de mathjs (190 Ko) : téléchargé seulement si le contenu affiché en contient un.
type MathGraph = typeof import("./mathGraph");
let loaded: MathGraph | null = null;
let loading = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || loading) return;
  loading = true;
  import("./mathGraph")
    .then((m) => { loaded = m; listeners.forEach((l) => l()); })
    .catch((error) => { loading = false; console.warn("[graphique]", error); });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Redessine le lecteur quand le moteur des graphiques arrive. */
export function useMathGraphReady(): boolean {
  return useSyncExternalStore(subscribe, () => loaded !== null, () => false);
}

/** Comme dans `mathGraph` ; tant que le moteur n'est pas là, l'emplacement du graphique reste vide. */
export function renderMathGraphPlaceholders(html: string): string {
  if (!html?.includes("math-graph-placeholder")) return html;
  if (loaded) return loaded.renderMathGraphPlaceholders(html);
  if (typeof window !== "undefined") load();
  return html;
}

export function enhanceMathGraphs(root: HTMLElement): void {
  if (loaded) loaded.enhanceMathGraphs(root);
  else if (root.querySelector(".math-graph")) load();
}
