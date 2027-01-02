import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";

/** La croix du site : le symbole seul, au même trait que la coche (CheckMark), jamais dans un rond. Elle prend la couleur du texte. */
export default function CrossMark({ className = "", size, style, ...props }: {
  className?: string;
  size?: number | string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-hidden"?: boolean | "true" | "false";
}) {
  const label = props["aria-label"];
  return (
    <span
      className={`cross-mark ${className}`}
      style={size ? { width: Number(size), height: Number(size), ...style } : style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
        <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
      </svg>
    </span>
  );
}

/** Même croix, pour les endroits qui attendent un composant d'icône (`icon={…}`). */
export const CrossMarkIcon = CrossMark as unknown as LucideIcon;
