import type { LucideIcon } from "lucide-react";

/**
 * La coche du site : le symbole seul, doré, au trait arrondi, sans carré ni pastille autour. Pour tout ce qui s'affiche « coché » sans
 * être une case à cliquer (listes d'avantages, objectifs, états « fait », choix sélectionnés). Dans un bouton, elle prend la couleur du texte.
 * S'emploie comme une icône : `className` ou `size` fixent la taille. `tone="success"` = vert, pour « bonne réponse ».
 */
export default function CheckMark({ className = "", size, checked = true, tone = "navy", ...props }: {
  className?: string;
  size?: number | string;
  checked?: boolean;
  tone?: "navy" | "success";
  "aria-label"?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) {
  const label = props["aria-label"];
  return (
    <span
      className={`check-mark ${checked ? "is-checked" : ""} ${tone === "success" ? "is-success" : ""} ${className}`}
      style={size ? { width: Number(size), height: Number(size) } : undefined}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2.5 8.8l3.6 3.7 7.4-8.6" />
      </svg>
    </span>
  );
}

/** Même coche, pour les endroits qui attendent un composant d'icône (`icon={…}`). */
export const CheckMarkIcon = CheckMark as unknown as LucideIcon;
export const SuccessMarkIcon = ((props: { className?: string }) => <CheckMark {...props} tone="success" />) as unknown as LucideIcon;
