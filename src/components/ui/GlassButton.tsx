"use client";

import Link from "@/components/AppLink";
import type { CSSProperties, ReactNode } from "react";
import { LiquidLayer } from "@/components/ui/LiquidGlass";
import { splitPositionClasses } from "@/lib/splitPositionClasses";

type GlassButtonVariant =
  | "gold"
  | "light"
  | "navy"
  | "outline"
  | "danger"
  | "ghost";

/** Un seul jeu de couleurs par variante : change ici pour changer tous les boutons du site. Couleurs UNIES (pas de dégradé) :
 * le moteur de verre lit `backgroundColor` et dessine lui-même reflets, relief et ombre. */
const VARIANTS: Record<GlassButtonVariant, CSSProperties> = {
  // Sur fond navy (héros, CTA final) — pilule dorée. Un doré translucide
  // virait au kaki sur le bleu nuit : doré du logo plein, avec un texte navy lisible.
  gold: {
    backgroundColor: "#d3af57",
    color: "var(--greek-blue)",
    borderColor: "rgba(240,214,150,0.55)",
  },
  // Sur fond navy — pilule claire secondaire.
  light: {
    backgroundColor: "rgba(255,255,255,0.14)",
    color: "rgba(240,237,232,0.9)",
    borderColor: "rgba(255,255,255,0.18)",
  },
  // Sur fond blanc (cartes tarifs) — pilule navy translucide, assez opaque
  // pour garder sa teinte (trop transparente sur fond blanc, elle vire gris).
  navy: {
    backgroundColor: "rgba(15,30,58,0.94)",
    color: "#fff",
    borderColor: "rgba(255,255,255,0.18)",
  },
  // Sur fond blanc (cartes tarifs) — contour navy.
  outline: {
    backgroundColor: "rgba(15,30,58,0.04)",
    color: "var(--greek-blue)",
    borderColor: "rgba(15,30,58,0.3)",
  },
  // Action destructive (supprimer/bannir) — partout, fond clair ou foncé.
  danger: {
    backgroundColor: "rgba(220,38,38,0.12)",
    color: "#dc2626",
    borderColor: "rgba(220,38,38,0.3)",
  },
  // Action secondaire discrète (annuler, fermer une modale) — sur fond blanc.
  ghost: {
    backgroundColor: "rgba(15,30,58,0.03)",
    color: "var(--text-muted)",
    borderColor: "rgba(15,30,58,0.12)",
  },
};

/** Sur fond bleu nuit : verre blanc très clair, quelle que soit la couleur de page lue par le moteur. */
const LIGHT_OPTICS = { tintColor: "#ffffff" };

interface GlassButtonProps {
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  variant?: GlassButtonVariant;
  className?: string;
  style?: CSSProperties;
  /** Le bouton (et son wrapper) remplit la largeur du parent, ex. dans une carte tarif. */
  fullWidth?: boolean;
  /** "full" = pilule (défaut) — "xl" = coin arrondi classique, pour les cartes tarifs. */
  rounded?: "full" | "xl";
  /** "md" = padding généreux (défaut, pages publiques) — "sm" = compact, pour
   * les actions denses (tableaux/modales admin, barres d'outils). */
  size?: "md" | "sm";
  /** Désactive le bouton (validation en cours, action indisponible) — visuel
   * grisé, ni clic ni navigation ni effets liquid glass. Si `href` est fourni
   * en même temps, la navigation est ignorée tant que `disabled` est vrai. */
  disabled?: boolean;
  /** "submit" dans un <form> : la touche Entrée d'un champ valide le
   * formulaire (sinon rien ne se passe, faute de bouton d'envoi). */
  type?: "button" | "submit";
  /** Verre fourni par GlassPopover, dont ce bouton ouvre le panneau. */
  glass?: ReactNode;
  /** Lien externe : s'ouvre dans un nouvel onglet. */
  external?: boolean;
}

/** Bouton « verre liquide » universel, le même partout sur le site. Le verre (reflets, gonflement au survol et à l'appui, étirement
 * quand on tire dessus) est dessiné par `LiquidLayer` ; l'apparence CSS sert avant son chargement et sans WebGL2.
 * `variant` donne la couleur ; « light » (sur fond bleu nuit) est transparent et déforme vraiment ce qu'il y a derrière.
 * `href` : vrai lien ; `onClick` : bouton. */
export default function GlassButton({
  href,
  external = false,
  onClick,
  children,
  variant = "gold",
  className = "",
  style,
  fullWidth = false,
  rounded = "full",
  size = "md",
  disabled = false,
  type = "button",
  glass: ownGlass,
}: GlassButtonProps) {
  const preset = VARIANTS[variant];
  const radiusClass = rounded === "xl" ? "rounded-xl" : "rounded-full";
  const sizeClass =
    size === "sm" ? "px-4 py-2 text-xs gap-1.5" : "px-8 py-4 text-sm gap-2";
  const disabledClass = disabled
    ? "opacity-50 pointer-events-none"
    : "cursor-pointer";
  // Les classes de position (fixed/absolute/top-*/left-*/z-*...) vont sur le
  // <span> englobant, vrai enfant de la mise en page — voir splitPositionClasses.ts.
  const { position: positionClasses, rest: restClassName } = splitPositionClasses(className);
  // La variante est dans la classe : c'est elle que le moteur de verre surveille. Sans ça, un bouton qui change de couleur gardait
  // l'ancien verre (texte bleu sur verre bleu dans le fil d'Ariane).
  const combinedClassName = `liquid-glass-btn is-${variant} relative isolate select-none inline-flex items-center justify-center ${disabledClass} ${radiusClass} ${sizeClass} font-[family-name:var(--font-body)] ${fullWidth ? "w-full" : ""} ${restClassName}`;
  const combinedStyle: CSSProperties = { ...preset, ...style };

  const glass = ownGlass ?? (variant === "light" ? <LiquidLayer tint={0.16} optics={LIGHT_OPTICS} /> : <LiquidLayer material="tinted" />);

  // Bouton d'un GlassPopover : sans ce repère, le moteur remplace la couleur du bouton par un verre clair (texte blanc sur blanc).
  const ownFill = ownGlass && variant !== "light" ? "" : undefined;

  return (
    <span
      className={`liquid-glass-wrap ${positionClasses}`}
      style={{
        display: fullWidth ? "block" : "inline-block",
        width: fullWidth ? "100%" : undefined,
      }}
    >
      {href && !disabled ? (
        <Link
          href={href}
          onClick={onClick}
          // Page complète préchargée au survol / au toucher : elle s'ouvre directement au clic (voir AppLink).
          intent={!external && href.startsWith("/")}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={combinedClassName}
          style={combinedStyle}
          data-glass-host=""
          data-glass-fill={ownFill}
          data-variant={variant}
          data-custom={style ? "" : undefined}
        >
          {glass}
          {children}
        </Link>
      ) : (
        <button
          type={type}
          onClick={disabled ? undefined : onClick}
          disabled={disabled}
          aria-disabled={disabled}
          className={combinedClassName}
          style={combinedStyle}
          data-glass-host=""
          data-glass-fill={ownFill}
          data-variant={variant}
          data-custom={style ? "" : undefined}
        >
          {glass}
          {children}
        </button>
      )}
    </span>
  );
}
