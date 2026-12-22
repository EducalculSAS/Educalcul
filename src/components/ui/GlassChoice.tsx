"use client";

import type { ButtonHTMLAttributes, Ref } from "react";
import { LiquidLayer } from "@/components/ui/LiquidGlass";

export type GlassTone =
  /** au repos */ | "idle"
  /** choisi : bleu nuit, texte blanc */ | "on"
  /** choisi, quand le contenu a ses propres couleurs (badge, tuile, texte à plusieurs tons) : voile doré */ | "soft"
  /** bonne réponse */ | "right"
  /** mauvaise réponse */ | "wrong"
  /** réponse non choisie, après correction */ | "dim";

/**
 * Tout ce qu'on choisit ou qu'on touche et qui n'est pas un simple bouton d'action : réponse de quiz, étiquette à déplacer, filtre,
 * tuile de choix, touche de clavier, pastille de couleur. Même verre que GlassButton, et c'est un vrai `<button>` : toutes ses
 * propriétés (onPointerDown, aria-*, disabled, style…) passent.
 *
 * - `shape` : « pill » (pastille), « row » (ligne pleine largeur, texte à gauche), « tile » (grande tuile), « key » (touche).
 * - `lite` : verre en CSS seulement, pour les éléments très nombreux (clavier) ou qu'on fait glisser.
 * Les marges intérieures et la taille du texte se donnent dans `className` ; les couleurs, jamais.
 */
export default function GlassChoice({
  tone = "idle",
  shape = "pill",
  lite = false,
  className = "",
  type = "button",
  children,
  ref,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: GlassTone;
  shape?: "pill" | "row" | "tile" | "key";
  lite?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type={type}
      {...props}
      data-glass-host={lite ? undefined : ""}
      // L'état est dans la classe : c'est elle que le moteur de verre surveille pour se redessiner.
      className={`liquid-glass-btn glass-choice is-${tone} glass-choice-${shape} relative isolate select-none ${className}`}
    >
      {!lite && <LiquidLayer material="tinted" />}
      {children}
    </button>
  );
}
