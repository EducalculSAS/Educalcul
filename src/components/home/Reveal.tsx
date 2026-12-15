"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Apparition au défilement façon Apple : fondu, léger zoom et montée, courbe douce (0.16, 1, 0.3, 1).
 * Sans bibliothèque d'animation (avant : framer-motion, 44 Ko de JavaScript sur la page d'accueil) :
 * un IntersectionObserver pose data-shown, et la transition est faite en CSS (voir .reveal dans globals.css).
 * Mouvement réduit demandé par le système : affichage immédiat, sans animation.
 */

type Vars = CSSProperties & Record<`--${string}`, string>;

function useReveal(margin: string, once: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.dataset.shown = "";
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.dataset.shown = "";
          if (once) io.disconnect();
        } else if (!once) {
          delete el.dataset.shown;
        }
      },
      { rootMargin: `0px 0px ${margin} 0px` },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin, once]);
  return ref;
}

interface RevealProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Décalage vertical de départ (px). */
  y?: number;
  /** Échelle de départ (1 = pas d'effet). */
  scale?: number;
  delay?: number;
  duration?: number;
  /** Distance avant l'écran où le déclenchement se produit (négatif = attend que l'élément soit bien entré). */
  margin?: string;
  once?: boolean;
}

export default function Reveal({
  children, className, style, y = 32, scale = 0.97, delay = 0, duration = 0.9, margin = "-80px", once = true,
}: RevealProps) {
  const ref = useReveal(margin, once);
  const vars: Vars = { ...style, "--rv-y": `${y}px`, "--rv-scale": String(scale), "--rv-dur": `${duration}s`, "--rv-delay": `${delay}s` };
  return (
    <div ref={ref} className={`reveal ${className ?? ""}`} style={vars}>
      {children}
    </div>
  );
}

/** Conteneur à enfants échelonnés : utiliser avec <RevealItem> à l'intérieur. */
export function RevealGroup({
  children, className, style, stagger = 0.12, margin = "-80px", once = true,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  stagger?: number;
  margin?: string;
  once?: boolean;
}) {
  const ref = useReveal(margin, once);
  useEffect(() => {
    // Décalage de chaque élément selon sa place : 0, 1 × stagger, 2 × stagger…
    ref.current?.querySelectorAll<HTMLElement>(":scope > .reveal-item").forEach((el, i) => {
      el.style.setProperty("--rv-delay", `${i * stagger}s`);
    });
  }, [ref, stagger, children]);
  return (
    <div ref={ref} className={`reveal-group ${className ?? ""}`} style={style}>
      {children}
    </div>
  );
}

export function RevealItem({
  children, className, style, y = 24, scale = 0.97, duration = 0.8,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  y?: number;
  scale?: number;
  duration?: number;
}) {
  const vars: Vars = { ...style, "--rv-y": `${y}px`, "--rv-scale": String(scale), "--rv-dur": `${duration}s` };
  return (
    <div className={`reveal-item ${className ?? ""}`} style={vars}>
      {children}
    </div>
  );
}
