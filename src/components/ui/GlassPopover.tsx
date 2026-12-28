"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePopupKit } from "@/components/ui/LiquidGlass";

interface GlassPopoverProps {
  open: boolean;
  /** Le bouton qui ouvre : passer `glass` à la prop `glass` de GlassButton / GlassIconButton. */
  trigger: (glass?: ReactNode) => ReactNode;
  children: ReactNode;
  /** Largeur, hauteur maximale et ordre d'empilement du panneau. */
  className?: string;
  /** Bouton posé sur un fond bleu nuit (barre du haut) : verre blanc très clair. */
  onDark?: boolean;
  /** Toujours l'animation CSS, sans moteur de verre : pour un bouton répété sur chaque carte d'une grille. */
  lite?: boolean;
}

/**
 * Menu ou panneau qui SORT de son bouton, comme chez Apple : le verre du bouton grandit jusqu'à devenir le panneau, puis y rentre à la
 * fermeture. S'aligne sous le bouton, à droite. Avant le chargement du verre (ou sans WebGL2), le panneau s'ouvre avec une animation CSS.
 * L'ouverture, la fermeture au clic extérieur et le clavier restent gérés par l'appelant.
 */
export default function GlassPopover(props: GlassPopoverProps) {
  const kit = usePopupKit();
  return kit && !props.lite ? <LiquidPopover {...props} kit={kit} /> : <PlainPopover {...props} />;
}

function PlainPopover({ open, trigger, children, className = "" }: GlassPopoverProps) {
  return (
    <div className="relative inline-block">
      {trigger()}
      {open && <div className={`menu-from-button absolute right-0 top-full mt-2 glass-panel overflow-hidden rounded-3xl ${className}`}>{children}</div>}
    </div>
  );
}

function LiquidPopover({ open, trigger, children, className = "", onDark = false, kit }: GlassPopoverProps & { kit: NonNullable<ReturnType<typeof usePopupKit>> }) {
  const { useGlassPopup, GlassPopupAnchor, GlassPopupSurface } = kit;
  const popup = useGlassPopup({ opening: "grow" });
  const panel = useRef<HTMLDivElement>(null);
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
    <div className={`glass-popover-root relative inline-block ${onDark ? "on-dark" : ""}`}>
      {trigger(<GlassPopupAnchor popup={popup} />)}
      {mounted && (
        <div
          ref={panel}
          data-glass-popup=""
          data-glass-skip=""
          data-glass-surface=""
          data-side="bottom"
          data-open={open ? "" : undefined}
          data-ending-style={open ? undefined : ""}
          inert={!open}
          className={`glass-popover absolute right-0 top-full mt-2 rounded-3xl ${className}`}
        >
          <GlassPopupSurface popup={popup} />
          <div data-glass-list="" className="glass-popover-body overflow-hidden rounded-[inherit]">{children}</div>
        </div>
      )}
    </div>
  );
}
