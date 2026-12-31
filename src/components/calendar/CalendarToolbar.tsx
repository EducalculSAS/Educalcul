"use client";

import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassIconButton from "@/components/ui/GlassIconButton";
import GlassMenu, { type GlassMenuItem } from "@/components/ui/GlassMenu";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { getEventTypeMeta } from "@/lib/calendarEventTypes";

export type View = "month" | "week" | "list";

/** Barre du calendrier : période, « Ajouter » et « … », vues, calendrier affiché, puis les types (légende et filtre). */
export default function CalendarToolbar({
  view, onView, periodLabel, onMove, owners, ownerId, onOwner, onAdd, menu, filters, hidden, onToggleFilter,
}: {
  view: View;
  onView: (v: View) => void;
  periodLabel: string;
  onMove: (dir: -1 | 1) => void;
  /** Choix du calendrier (parent seulement). */
  owners: { id: string; label: string }[] | null;
  ownerId: string;
  onOwner: (id: string) => void;
  onAdd: () => void;
  menu: (GlassMenuItem | false)[];
  filters: { id: string; label: string }[];
  hidden: Set<string>;
  onToggleFilter: (id: string) => void;
}) {
  return (
    <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-4 space-y-3">
      {view === "list" ? (
        <h2 className="font-[family-name:var(--font-display)] font-bold text-xl text-[var(--greek-blue)] text-center">Les 3 prochains mois</h2>
      ) : (
        <div className="flex items-center justify-between sm:justify-center gap-3">
          <GlassIconButton icon={ChevronLeft} color="gray" onClick={() => onMove(-1)} aria-label="Période précédente" />
          <h2 className="font-[family-name:var(--font-display)] font-bold text-xl text-[var(--greek-blue)] sm:min-w-[14rem] text-center first-letter:uppercase">{periodLabel}</h2>
          <GlassIconButton icon={ChevronRight} color="gray" onClick={() => onMove(1)} aria-label="Période suivante" />
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <GlassSegmentedControl
          size="sm"
          value={view}
          onChange={(v) => onView(v as View)}
          options={[{ id: "month", label: "Mois" }, { id: "week", label: "Semaine" }, { id: "list", label: "À venir" }]}
        />
        <div className="flex items-center gap-2 ml-auto">
          {/* Téléphone : l'icône seule, pour tenir sur la ligne des vues. */}
          <span className="sm:hidden flex"><GlassIconButton icon={CalendarPlus} color="navy" onClick={onAdd} aria-label="Ajouter un événement" /></span>
          <span className="hidden sm:flex">
            <GlassButton variant="navy" size="sm" onClick={onAdd}>
              <CalendarPlus className="w-4 h-4" /> Ajouter
            </GlassButton>
          </span>
          <GlassMenu label="Actions du calendrier" size="md" items={menu} />
        </div>
      </div>
      {owners && <GlassSegmentedControl size="sm" value={ownerId} onChange={onOwner} options={owners} />}
      <div className="flex gap-1.5 overflow-x-auto overflow-y-hidden -my-1.5 py-1.5 sm:flex-wrap" role="group" aria-label="Filtrer par type">
        {filters.map((f) => {
          const on = !hidden.has(f.id);
          return (
            <GlassChoice key={f.id} aria-pressed={on} onClick={() => onToggleFilter(f.id)} className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${on ? "" : "opacity-50 line-through"}`}>
              <span className="w-2 h-2 rounded-full" style={{ background: getEventTypeMeta(f.id).color }} /> {f.label}
            </GlassChoice>
          );
        })}
      </div>
    </div>
  );
}
