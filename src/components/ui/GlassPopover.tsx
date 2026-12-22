"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LiquidSleep } from "@/components/ui/LiquidGlass";
import { film, simulate, springsAt, type Springs } from "@/components/ui/popoverMotion";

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
 * Panneau qui SORT de son bouton, comme chez Apple : le bouton devient une goutte de verre, lancée un peu plus loin que le panneau, qui
 * revient et s'arrondit ; à la fermeture elle rentre dans le bouton, qui réapparaît. S'aligne sous le bouton, à droite.
 * L'ouverture, le clic extérieur et le clavier restent gérés par l'appelant.
 *
 * Le mouvement est celui d'origine (popoverMotion.ts), mais il ne touche QUE `transform` et `opacity` : la puce graphique le joue à la
 * fréquence de l'écran, même si la page travaille. Ne pas y ajouter de flou, de rayon, de découpe ou de taille animés, ni de verre WebGL.
 */
export default function GlassPopover({ open, trigger, children, className = "" }: GlassPopoverProps) {
  const button = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  /** Mouvement en cours : interrompu, le suivant repart de là, à la même vitesse. */
  const playing = useRef<{ frames: Springs[]; clock: Animation } | null>(null);
  const [mounted, setMounted] = useState(open);
  const [settled, setSettled] = useState(false);
  if (open && !mounted) setMounted(true);

  useIsoLayoutEffect(() => {
    const el = stage.current;
    const host = button.current;
    const from = host?.querySelector("button");
    if (!mounted || !el || !host || !from) return;
    const done = () => {
      playing.current = null;
      if (open) setSettled(true);
      else { setMounted(false); setSettled(false); }
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = setTimeout(done, 0);
      return () => clearTimeout(t);
    }
    const was = playing.current;
    const at = was && was.frames[Math.min(was.frames.length - 1, Math.round(Number(was.clock.currentTime ?? 0) / (1000 / 60)))];
    // Tailles au repos : le panneau n'est mesuré qu'une fois, avant d'être découpé en goutte.
    el.removeAttribute("data-moving");
    const box = { w: el.offsetWidth, h: el.offsetHeight };
    const b = from.getBoundingClientRect();
    const p = el.getBoundingClientRect();
    const frames = simulate(at ?? springsAt(open ? 0 : 1), open);
    const reel = film(frames, { x: b.left - p.left, y: b.top - p.top, w: b.width, h: b.height }, box);

    const sheet = el.querySelector<HTMLElement>(".glass-popover")!;
    Object.assign(el.style, { width: `${box.w}px`, height: `${box.h}px` });
    Object.assign(sheet.style, { width: `${box.w}px`, height: `${box.h}px` });
    el.style.setProperty("--drop", `${reel.side}px`);
    el.setAttribute("data-moving", "");

    const time: KeyframeAnimationOptions = { duration: reel.duration, easing: "linear", fill: "both" };
    const corners = [...el.querySelectorAll<HTMLElement>(".glass-popover-corner")];
    const clock = sheet.animate(reel.sheet, time);
    const all = [
      clock,
      ...corners.map((c, i) => c.animate(reel.corners[i], time)),
      el.querySelector(".glass-popover-shade")!.animate(reel.shade, time),
      sheet.firstElementChild!.animate(reel.body, time),
      host.animate(reel.button, time),
    ];
    playing.current = { frames, clock };
    let alive = true;
    const rest = () => {
      // Ouvert, le bouton est devenu le panneau : il reste effacé (et cliquable) jusqu'à la fermeture.
      host.style.opacity = open ? "0" : "";
      all.forEach((a) => a.cancel());
      el.removeAttribute("data-moving");
      el.removeAttribute("style");
      sheet.style.removeProperty("width");
      sheet.style.removeProperty("height");
    };
    clock.finished.then(() => {
      if (!alive) return;
      rest();
      done();
    }, () => {});
    return () => {
      alive = false;
      // Les positions en cours sont déjà lues par l'effet suivant (playing) : ces animations peuvent partir.
      queueMicrotask(() => all.forEach((a) => a.cancel()));
    };
  }, [open, mounted]);

  return (
    <div className="relative inline-block">
      <div ref={button} className="inline-block">{trigger}</div>
      {mounted && (
        <div ref={stage} inert={!open} className={`glass-popover-stage absolute right-0 top-full mt-2 ${className}`}>
          <div className="glass-popover-shade" />
          <div className="glass-popover-corner [border-top-left-radius:24px]">
            <div className="glass-popover-corner [border-top-right-radius:24px]">
              <div className="glass-popover-corner [border-bottom-right-radius:24px]">
                <div className="glass-popover-corner [border-bottom-left-radius:24px]">
                  <div data-glass-surface="" className="glass-popover glass-panel overflow-hidden rounded-3xl">
                    <div className="glass-popover-body">
                      {/* Le verre des boutons du panneau se dessine une fois le panneau posé. */}
                      <LiquidSleep asleep={!settled}>{children}</LiquidSleep>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
