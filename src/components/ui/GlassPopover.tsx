"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { replayHover, useArmed, usePopupKit, type PopupKit } from "@/components/ui/LiquidGlass";

interface GlassPopoverProps {
  open: boolean;
  /** Le bouton qui ouvre : passer `glass` à la prop `glass` de GlassButton / GlassIconButton. */
  trigger: (glass: ReactNode) => ReactNode;
  children: ReactNode;
  /** Largeur, hauteur maximale et ordre d'empilement du panneau. */
  className?: string;
  /** Bouton posé sur un fond bleu nuit (barre du haut) : verre blanc très clair. */
  onDark?: boolean;
  /** « top » : le panneau sort vers le haut (bouton collé en bas de l'écran). */
  side?: "top" | "bottom";
}

type Popup = ReturnType<PopupKit["useGlassPopup"]>;

/** Crée l'animation du moteur dans un composant à part : son arrivée ne remplace pas le bouton (sinon le clic en cours serait perdu). */
function PopupMaker({ kit, onReady }: { kit: PopupKit; onReady: (popup: Popup) => void }) {
  const popup = kit.useGlassPopup({ opening: "grow" });
  useEffect(() => onReady(popup), [popup, onReady]);
  return null;
}

/**
 * Menu ou panneau qui SORT de son bouton, comme chez Apple : le verre du bouton grandit jusqu'à devenir le panneau, puis y rentre à la
 * fermeture. S'aligne sous le bouton, à droite. Avant le chargement du verre (ou sans WebGL2), le panneau s'ouvre avec une animation CSS.
 * L'ouverture, la fermeture au clic extérieur et le clavier restent gérés par l'appelant.
 */
export default function GlassPopover({ open, trigger, children, className = "", onDark = false, side = "bottom" }: GlassPopoverProps) {
  const root = useRef<HTMLDivElement>(null);
  const kit = usePopupKit(useArmed(() => root.current));
  const [popup, setPopup] = useState<Popup | null>(null);
  // Jamais de changement de version pendant que le panneau est ouvert.
  const [canSwap, setCanSwap] = useState(false);
  if (popup && !open && !canSwap) setCanSwap(true);
  const liquid = kit && popup && canSwap ? { kit, popup } : null;
  useEffect(() => { if (canSwap) replayHover(root.current?.querySelector("[data-glass-host]")); }, [canSwap]);

  const panel = useRef<HTMLDivElement>(null);
  const place = side === "top" ? "bottom-full mb-2" : "top-full mt-2";
  // Bouton près du bord gauche (téléphone) : le panneau, aligné à droite, sortirait de l'écran.
  const keepOnScreen = useCallback((el: HTMLDivElement | null) => {
    if (!el || !root.current) return;
    const left = root.current.getBoundingClientRect().right - el.offsetWidth - 8;
    el.style.right = left < 0 ? `${left}px` : "";
  }, []);
  const attach = useCallback((el: HTMLDivElement | null) => { panel.current = el; keepOnScreen(el); }, [keepOnScreen]);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);

  // À la fermeture, le panneau reste en place le temps que le verre rentre dans le bouton (le moteur termine alors l'animation d'attente).
  useEffect(() => {
    if (open || !mounted) return;
    let alive = true;
    const done = () => { if (alive) setMounted(false); };
    const raf = requestAnimationFrame(() => {
      const waits = panel.current?.getAnimations({ subtree: true }).filter((a) => (a as CSSAnimation).animationName === "glass-hold") ?? [];
      Promise.allSettled(waits.map((a) => a.finished)).then(done);
    });
    const safety = setTimeout(done, 1200);
    return () => { alive = false; cancelAnimationFrame(raf); clearTimeout(safety); };
  }, [open, mounted]);

  return (
    <div ref={root} className={`glass-popover-root relative inline-block ${onDark ? "on-dark" : ""}`}>
      {kit && <PopupMaker kit={kit} onReady={setPopup} />}
      {trigger(liquid ? <liquid.kit.GlassPopupAnchor popup={liquid.popup} /> : <span hidden />)}
      {liquid && mounted && (
        <div
          ref={attach}
          data-glass-popup=""
          data-glass-skip=""
          data-glass-surface=""
          data-side={side}
          data-open={open ? "" : undefined}
          data-ending-style={open ? undefined : ""}
          inert={!open}
          className={`glass-popover absolute right-0 ${place} rounded-3xl ${className}`}
        >
          <liquid.kit.GlassPopupSurface popup={liquid.popup} />
          <div data-glass-list="" className="glass-popover-body overflow-hidden rounded-[inherit]">{children}</div>
        </div>
      )}
      {!liquid && open && <div ref={keepOnScreen} className={`menu-from-button absolute right-0 ${place} ${side === "top" ? "origin-bottom-right" : ""} glass-panel overflow-hidden rounded-3xl ${className}`}>{children}</div>}
    </div>
  );
}
