"use client";

import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, type LucideIcon } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassPopover from "@/components/ui/GlassPopover";

export interface GlassMenuItem {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  /** Action qui supprime : en rouge, séparée des autres. */
  danger?: boolean;
  disabled?: boolean;
  /** Le menu reste ouvert (ex. déplacer d'un cran, plusieurs fois de suite). */
  keepOpen?: boolean;
}

/**
 * Menu d'actions qui sort de son bouton : à utiliser dès qu'il y aurait plus de deux boutons côte à côte.
 * Sans `button` : petit bouton rond « … » (cartes, lignes de liste). Avec `button` : bouton principal avec texte (« Nouveau »).
 * Les entrées `false` / `null` sont ignorées, pour écrire `condition && { … }`.
 */
export default function GlassMenu({
  label,
  items,
  button,
  size = "sm",
  side,
  wide = false,
}: {
  /** Lu par les lecteurs d'écran, ex. « Actions de Fractions ». */
  label: string;
  items: (GlassMenuItem | false | null | undefined)[];
  button?: { icon: LucideIcon; text: string; variant?: "navy" | "outline" };
  /** Libellés longs : panneau plus large, texte à la ligne, liste qui défile. */
  wide?: boolean;
  /** Taille du « … », pour l'accorder aux boutons voisins. */
  size?: "sm" | "md";
  side?: "top" | "bottom";
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const shown = items.filter((item): item is GlassMenuItem => !!item);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    // Carte en bas de l'écran : une fois ouvert, le menu est ramené dans la vue.
    const reveal = setTimeout(() => root.current?.querySelector("[role=menu]")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 400);
    return () => { document.removeEventListener("pointerdown", outside); clearTimeout(reveal); };
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.stopPropagation();
      setOpen(false);
      root.current?.querySelector("button")?.focus();
      return;
    }
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const rows = [...(root.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    rows[at < 0 && step < 0 ? rows.length - 1 : (at + step + rows.length) % rows.length]?.focus();
  };

  const toggle = () => setOpen((o) => !o);

  return (
    // Le clic ne doit pas ouvrir la carte ou la ligne qui contient le menu.
    <div ref={root} className="inline-block" onKeyDown={onKeyDown} onClick={(e) => e.stopPropagation()}>
      <GlassPopover
        open={open}
        side={side}
        className={`z-[60] ${wide ? "w-80 max-w-[calc(100vw-2rem)]" : "w-60"}`}
        trigger={(glass) =>
          button ? (
            <GlassButton size="sm" variant={button.variant ?? "navy"} glass={glass} onClick={toggle}>
              <button.icon size={18} aria-hidden="true" />
              {/* Dans une balise : le verre efface le texte avec l'icône à l'ouverture. */}
              <span>{button.text}</span>
            </GlassButton>
          ) : (
            <GlassIconButton glass={glass} icon={MoreHorizontal} size={size} color="navy" aria-label={label} onClick={toggle} />
          )
        }
      >
        <div className="flex items-center justify-between gap-2 py-2 pl-4 pr-2.5 border-b border-[rgba(197,161,72,0.2)]">
          <span className="text-sm font-bold text-[var(--greek-blue)]">{button?.text ?? "Actions"}</span>
          <GlassCloseButton size="sm" onClick={() => setOpen(false)} aria-label="Fermer le menu" />
        </div>
        <div role="menu" aria-label={label} className={`p-1.5 text-left ${wide ? "max-h-[50dvh] overflow-y-auto overscroll-contain" : ""}`}>
          {shown.map((item, i) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                if (!item.keepOpen) setOpen(false);
                item.onSelect();
              }}
              className={`glass-menu-item ${wide ? "!whitespace-normal" : ""} ${item.danger ? "is-danger" : ""} ${item.danger && i > 0 ? "mt-1" : ""}`}
            >
              <item.icon size={17} aria-hidden="true" className="shrink-0" />
              {item.label}
            </button>
          ))}
        </div>
      </GlassPopover>
    </div>
  );
}
