"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Barre du bas qui se range quand on descend dans la lecture (comme la barre de Safari) et revient dès qu'on
 * remonte, qu'on arrive en bas ou tout en haut. Sur téléphone seulement : sur ordinateur la barre reste fixe.
 * `deps` relance l'écoute quand la zone défilante change (autre leçon, autre écran).
 */
export function useHideOnScroll(scrollRef: RefObject<HTMLElement | null>, deps: unknown[] = []): boolean {
  const [hidden, setHidden] = useState(false);
  // La zone défilante peut apparaître après coup (écran de chargement d'abord) : on suit l'élément réel, pas seulement
  // son montage initial, sinon l'écoute ne s'attache jamais et la barre ne se range plus.
  const [el, setEl] = useState<HTMLElement | null>(null);
  // Volontairement à chaque rendu ; sans effet si l'élément n'a pas changé.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (scrollRef.current !== el) setEl(scrollRef.current);
  });

  useEffect(() => {
    if (!el) return;
    const mq = window.matchMedia("(max-width: 767px)");
    let last = el.scrollTop;
    let acc = 0;
    setHidden(false);
    const onScroll = () => {
      if (!mq.matches) { setHidden(false); return; }
      const max = el.scrollHeight - el.clientHeight;
      // Borné : le rebond de Safari en haut et en bas ne compte pas comme un changement de sens.
      const top = Math.min(Math.max(el.scrollTop, 0), Math.max(max, 0));
      const delta = top - last;
      last = top;
      const nearBottom = max - top < 96;
      if (top < 24 || nearBottom) { acc = 0; setHidden(false); return; }
      // Cumul dans le même sens : un petit tremblement du doigt ne doit pas faire clignoter la barre.
      acc = Math.sign(delta) === Math.sign(acc) ? acc + delta : delta;
      if (acc > 24) setHidden(true);
      else if (acc < -12) setHidden(false);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `deps` est la liste voulue par l'appelant
  }, [el, ...deps]);

  return hidden;
}
