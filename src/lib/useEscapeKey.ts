"use client";

import { useEffect, useRef } from "react";

/**
 * Échap ferme la fenêtre (comme GlassDialog). À réserver aux fenêtres où fermer
 * ne fait rien perdre (confirmation, petit formulaire) : pas aux grands éditeurs.
 */
export function useEscapeKey(active: boolean, onEscape: () => void) {
  const cb = useRef(onEscape);
  useEffect(() => { cb.current = onEscape; });
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") cb.current(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);
}
