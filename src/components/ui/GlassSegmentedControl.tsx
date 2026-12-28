"use client";

import { LiquidLens, useLiquidReady } from "@/components/ui/LiquidGlass";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface Option {
  id: string;
  label: ReactNode;
  /** Zone de dépôt (glisser-déposer) : l'option devient dorée quand `hot` est vrai. */
  hot?: boolean;
  onDragOver?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Sélecteur « verre liquide » : une loupe de verre voyage jusqu'à l'option choisie, grossit et déforme les textes qu'elle traverse,
 * puis redevient le pavé bleu. On peut aussi appuyer et la faire glisser. Sans WebGL2 ou avec « réduire les animations », le pavé
 * saute simplement à sa place.
 *
 * Toujours sur UNE ligne : si les options ne tiennent pas (téléphone), la piste défile horizontalement. Le défilement est porté par un
 * cadre plus haut que la piste (marges négatives), pour que la loupe puisse en déborder sans être coupée. */
export default function GlassSegmentedControl({
  options,
  value,
  onChange,
  size = "md",
  className = "",
}: {
  options: Option[];
  value: string;
  onChange: (id: string) => void;
  size?: "sm" | "md";
  className?: string;
  /** Conservé pour compatibilité : la piste ne passe plus jamais à la ligne. */
  nowrap?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const valueRef = useRef(value);
  useIsoLayoutEffect(() => { valueRef.current = value; });
  const [overflowing, setOverflowing] = useState(false);

  // Amène l'option choisie au centre de la piste (sans faire défiler la page).
  const revealValue = useCallback((smooth: boolean) => {
    const c = scrollerRef.current;
    const btn = btnRefs.current[valueRef.current];
    if (!c || !btn || c.scrollWidth <= c.clientWidth + 1) return;
    const target = btn.offsetLeft - (c.clientWidth - btn.offsetWidth) / 2;
    c.scrollTo({ left: Math.max(0, target), behavior: smooth ? "smooth" : "auto" });
  }, []);

  // Sans carte graphique : le pavé glisse et s'étire en CSS (transform seul, donc fluide partout).
  const liquid = useLiquidReady();
  const lastBox = useRef<{ x: number; w: number } | null>(null);
  useIsoLayoutEffect(() => {
    const btn = btnRefs.current[value];
    if (!btn) return;
    const from = lastBox.current;
    const to = { x: btn.offsetLeft, w: btn.offsetWidth };
    lastBox.current = to;
    const pill = btn.querySelector<HTMLElement>("[data-glass-highlight]");
    if (liquid || !pill || !from || !to.w || from.x === to.x || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dx = from.x - to.x;
    pill.style.transformOrigin = "left";
    pill.animate(
      [
        { transform: `translateX(${dx}px) scale(${from.w / to.w}, 1)` },
        { transform: `translateX(${dx * 0.4}px) scale(${(from.w / to.w + 1) / 2 + 0.12}, 1.16)`, offset: 0.4 },
        { transform: `translateX(${dx * -0.03}px) scale(1.02, 1)`, offset: 0.8 },
        { transform: "none" },
      ],
      { duration: 420, easing: "ease-out" },
    );
  }, [value, liquid]);

  const mountedRef = useRef(false);
  useIsoLayoutEffect(() => {
    const first = !mountedRef.current;
    mountedRef.current = true;
    const raf = requestAnimationFrame(() => revealValue(!first));
    return () => cancelAnimationFrame(raf);
  }, [value, options.length, revealValue]);

  useEffect(() => {
    const c = scrollerRef.current;
    if (!c) return;
    let firstSize = true;
    const ro = new ResizeObserver(() => {
      setOverflowing(c.scrollWidth > c.clientWidth + 1);
      // Première vraie mesure (fenêtre qui finit de s'ouvrir, onglet affiché) : on centre l'option choisie une fois.
      if (firstSize && c.clientWidth > 0) {
        firstSize = false;
        revealValue(false);
      }
    });
    ro.observe(c);
    if (c.firstElementChild) ro.observe(c.firstElementChild);
    return () => ro.disconnect();
  }, [options.length, revealValue]);

  const padding = size === "sm" ? "px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs" : "px-1.5 sm:px-5 py-2 text-[11px] sm:text-sm";

  return (
    <div className={`relative inline-flex w-fit max-w-full ${className}`}>
      <div ref={scrollerRef} className={`glass-segmented relative flex min-w-0 flex-1 -my-4 py-4 ${overflowing ? "overflow-x-auto overflow-y-hidden overscroll-x-contain" : ""}`}>
        <div
          role="tablist"
          data-glass-host=""
          data-overflowing={overflowing ? "" : undefined}
          className="glass-segmented-track relative isolate inline-flex min-w-full w-max flex-nowrap gap-1 rounded-full border border-[var(--greek-border)] bg-[rgba(255,255,255,0.65)]"
        >
          <LiquidLens value={value} orientation="horizontal" />
          {options.map((o) => {
            const selected = value === o.id;
            return (
              <button
                key={o.id}
                ref={(el) => {
                  btnRefs.current[o.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                onDragOver={o.onDragOver}
                onDragLeave={o.onDragLeave}
                onDrop={o.onDrop}
                // Ne vole pas le focus (ex. onglets du clavier mathématique : le champ de saisie garde le focus).
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (!selected) onChange(o.id);
                }}
                className={`glass-segmented-option relative shrink-0 whitespace-nowrap cursor-pointer select-none ${padding} rounded-full font-bold font-[family-name:var(--font-display)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--greek-gold)]`}
              >
                {selected && <span aria-hidden="true" data-glass-highlight="" className="absolute inset-0 rounded-full bg-[var(--greek-blue)]" />}
                {o.hot && <span aria-hidden="true" className="absolute inset-0 rounded-full bg-[var(--greek-gold)]" />}
                <span className="relative z-20" data-hot={o.hot ? "" : undefined}>{o.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
