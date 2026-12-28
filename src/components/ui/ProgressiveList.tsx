"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** De quoi remplir un grand écran et la hauteur suivante. */
const STEP = 24;

/**
 * Longue grille de fiches déjà en mémoire : seules les premières sont dessinées, les suivantes arrivent bien avant
 * d'être visibles pendant le défilement. Dessiner 400 fiches d'un coup figeait la page.
 * Donner une `key` propre au dossier affiché, pour repartir du début dans le suivant.
 */
export default function ProgressiveList<T>({ items, children, atLeast = 0 }: { items: T[]; children: (item: T, index: number) => ReactNode; atLeast?: number }) {
  const [count, setCount] = useState(Math.max(STEP, atLeast));
  const end = useRef<HTMLDivElement>(null);
  const more = items.length > count;

  useEffect(() => {
    if (!more || !end.current) return;
    // `some` : le navigateur peut livrer plusieurs mesures d'un coup, la première « pas encore visible ».
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) setCount((n) => n + STEP); }, { rootMargin: "1200px 0px" });
    io.observe(end.current);
    return () => io.disconnect();
  }, [more, count]);

  return (
    <>
      {items.slice(0, count).map(children)}
      {more && <div ref={end} className="col-span-full h-px" aria-hidden="true" />}
    </>
  );
}
