"use client";

import type { ReactNode } from "react";
import LoaderDots from "@/components/LoaderDots";
import Link from "@/components/AppLink";
import { X, type LucideIcon } from "lucide-react";
import CrossMark, { CrossMarkIcon } from "@/components/ui/CrossMark";
import { LiquidLayer } from "@/components/ui/LiquidGlass";
import { splitPositionClasses } from "@/lib/splitPositionClasses";

type GlassIconButtonColor = "navy" | "gold" | "gray" | "orange" | "red" | "green" | "white";

// Une teinte par sens sémantique du bouton d'origine (voir/preview → gray,
// télécharger/exporter → gold, avertissement/bannir → orange, supprimer →
// red, valider/activer → green, action neutre → navy, sur fond sombre →
// white) — même verre liquide partout, seule la
// couleur change.
const COLOR_VARIANTS: Record<GlassIconButtonColor, string> = {
  navy: "bg-[rgba(15,30,58,0.08)] text-[var(--greek-blue)] hover:bg-[rgba(15,30,58,0.14)]",
  gold: "bg-[rgba(197,161,72,0.12)] text-[var(--greek-gold)] hover:bg-[rgba(197,161,72,0.2)]",
  gray: "bg-[rgba(15,30,58,0.06)] text-[var(--text-muted)] hover:bg-[rgba(15,30,58,0.1)] hover:text-[var(--greek-blue)]",
  orange: "bg-[rgba(234,88,12,0.1)] text-[#ea580c] hover:bg-[rgba(234,88,12,0.18)]",
  red: "bg-[rgba(220,38,38,0.1)] text-[#dc2626] hover:bg-[rgba(220,38,38,0.18)]",
  green: "bg-[rgba(22,163,74,0.1)] text-[#16a34a] hover:bg-[rgba(22,163,74,0.18)]",
  white: "bg-white/10 text-white hover:bg-white/20",
};

const WHITE_OPTICS = { tintColor: "#ffffff" };

interface GlassIconButtonProps {
  icon: LucideIcon;
  onClick?: (e: React.MouseEvent) => void;
  href?: string;
  color?: GlassIconButtonColor;
  size?: "sm" | "md";
  className?: string;
  disabled?: boolean;
  /** Affiche un spinner à la place de l'icône et bloque le clic. */
  loading?: boolean;
  /** Verre fourni par GlassPopover, dont ce bouton ouvre le panneau. */
  glass?: ReactNode;
  "aria-label": string;
}

/** Couleur d'une croix : elle est seule, sans rond ni fond autour. */
const CROSS_COLORS: Record<GlassIconButtonColor, string> = {
  navy: "text-[var(--greek-blue)]",
  gold: "text-[var(--greek-gold)]",
  gray: "text-[var(--greek-blue)]",
  orange: "text-[#ea580c]",
  red: "text-[#dc2626]",
  green: "text-[#16a34a]",
  white: "text-white",
};

/** Bouton icône rond « verre liquide » — brique de GlassCloseButton (icône X figée) et de toute action icône seule du site.
 * Même verre que GlassButton (voir LiquidGlass.tsx) ; seule la couleur change. */
export default function GlassIconButton({
  icon: Icon,
  onClick,
  href,
  color = "navy",
  size = "md",
  className = "",
  disabled = false,
  loading = false,
  glass: ownGlass,
  "aria-label": ariaLabel,
}: GlassIconButtonProps) {
  const isDisabled = disabled || loading;
  const cross = Icon === X || Icon === CrossMarkIcon;
  const sizeClasses = size === "sm" ? "w-7 h-7" : "w-9 h-9";
  const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const disabledClass = isDisabled ? "opacity-40 pointer-events-none" : "cursor-pointer";
  // Les classes de position vont sur le <span> englobant : voir splitPositionClasses.ts.
  const { position: positionClasses, rest: restClassName } = splitPositionClasses(className);
  const combinedClassName = cross
    ? `relative before:absolute before:-inset-1.5 select-none inline-flex items-center justify-center shrink-0 transition-[opacity,scale] hover:opacity-70 active:scale-90 ${sizeClasses} ${CROSS_COLORS[color]} ${disabledClass} ${restClassName}`
    : `glass-icon-btn liquid-glass-btn is-${color} relative isolate select-none rounded-full inline-flex items-center justify-center shrink-0 transition-colors ${sizeClasses} ${COLOR_VARIANTS[color]} ${disabledClass} ${restClassName}`;

  const symbol = loading ? <LoaderDots /> : cross ? <CrossMark className={iconSize} /> : <Icon className={iconSize} strokeWidth={2.25} />;
  const glass = cross ? null : ownGlass ?? (color === "white" ? <LiquidLayer tint={0.14} optics={WHITE_OPTICS} /> : <LiquidLayer material="tinted" />);

  return (
    <span className={`liquid-glass-wrap inline-block ${positionClasses}`}>
      {href && !isDisabled ? (
        <Link
          href={href}
          data-glass-host={cross ? undefined : ""}
          aria-label={ariaLabel}
          title={ariaLabel}
          className={combinedClassName}
        >
          {glass}
          {symbol}
        </Link>
      ) : (
        <button
          type="button"
          onClick={isDisabled ? undefined : onClick}
          disabled={isDisabled}
          aria-disabled={isDisabled}
          data-glass-host={cross ? undefined : ""}
          aria-label={ariaLabel}
          title={ariaLabel}
          className={combinedClassName}
        >
          {glass}
          {symbol}
        </button>
      )}
    </span>
  );
}
