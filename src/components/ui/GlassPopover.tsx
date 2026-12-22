"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LiquidSleep } from "@/components/ui/LiquidGlass";

interface GlassPopoverProps {
  open: boolean;
  /** Le bouton qui ouvre. */
  trigger: ReactNode;
  children: ReactNode;
  /** Largeur, hauteur maximale et ordre d'empilement du panneau. */
  className?: string;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Panneau qui SORT de son bouton, comme chez Apple : une goutte de verre part du bouton, grandit avec un léger rebond, puis y rentre à la
 * fermeture. S'aligne sous le bouton, à droite. L'ouverture, le clic extérieur et le clavier restent gérés par l'appelant.
 *
 * L'animation ne touche QUE `transform` et `opacity` : c'est la puce graphique qui la joue, à la fréquence de l'écran, même si la page
 * travaille. Ne pas y ajouter de flou, de rayon ou de taille (ni de verre WebGL redessiné à chaque image) : le téléphone retombe à 30 images/s.
 */
export default function GlassPopover({ open, trigger, children, className = "" }: GlassPopoverProps) {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(open);
  const [settled, setSettled] = useState(false);
  if (open && !mounted) setMounted(true);

  useIsoLayoutEffect(() => {
    const el = panel.current;
    const button = root.current?.querySelector("button");
    if (!mounted || !el || !button || !body.current) return;
    const done = () => { if (open) setSettled(true); else { setMounted(false); setSettled(false); } };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(done, 0);
      return () => clearTimeout(t);
    }
    // Tailles de mise en page (sans l'animation en cours), centre du bouton compris.
    const b = button.getBoundingClientRect();
    const r = root.current!.getBoundingClientRect();
    const right = r.right - parseFloat(getComputedStyle(el).right || "0");
    const dx = b.left + b.width / 2 - (right - el.offsetWidth / 2);
    const dy = b.top + b.height / 2 - (r.top + el.offsetTop + el.offsetHeight / 2);
    const drop = `translate(${dx}px, ${dy}px) scale(${b.width / el.offsetWidth}, ${b.height / el.offsetHeight})`;
    // Interrompue en cours de route, l'animation repart d'où elle en est.
    const at = getComputedStyle(el);
    const now = { transform: at.transform === "none" ? (open ? drop : "none") : at.transform, opacity: at.opacity };
    const text = getComputedStyle(body.current).opacity;
    const running = [el, body.current].flatMap((e) => e.getAnimations());
    const fresh = running.length === 0;
    running.forEach((a) => a.cancel());
    const shell = open
      ? el.animate([{ transform: now.transform, opacity: fresh ? 0.4 : now.opacity }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }],
          { duration: 420, easing: "cubic-bezier(0.3, 1.25, 0.5, 1)", fill: "backwards" })
      : el.animate([{ transform: now.transform, opacity: now.opacity }, { opacity: 1, offset: 0.7 }, { transform: drop, opacity: 0 }],
          { duration: 240, easing: "cubic-bezier(0.5, 0, 0.75, 0.6)", fill: "forwards" });
    body.current.animate([{ opacity: open && fresh ? 0 : text }, { opacity: open ? 1 : 0 }],
      { duration: open ? 220 : 110, delay: open && fresh ? 110 : 0, easing: "ease-out", fill: open ? "backwards" : "forwards" });
    let alive = true;
    shell.finished.then(() => { if (alive) done(); }, () => {});
    return () => { alive = false; };
  }, [open, mounted]);

  return (
    <div ref={root} className="relative inline-block">
      {trigger}
      {mounted && (
        <div
          ref={panel}
          data-glass-surface=""
          inert={!open}
          className={`glass-popover glass-panel absolute right-0 top-full mt-2 overflow-hidden rounded-3xl will-change-transform ${className}`}
        >
          <div ref={body}>
            {/* Le verre des boutons du panneau se dessine une fois le panneau posé. */}
            <LiquidSleep asleep={!settled}>{children}</LiquidSleep>
          </div>
        </div>
      )}
    </div>
  );
}
