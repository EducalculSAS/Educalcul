"use client";

import CheckMark from "@/components/ui/CheckMark";
import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import { getEventTypeMeta } from "@/lib/calendarEventTypes";
import {
  type CalendarEventItem, DAYS_SHORT, MONTHS_SHORT, addDaysIso, fromIso, longDate, monthCells, relativeDay, timeLabel,
} from "./calendarUtils";

/* ── Vues ─────────────────────────────────────────────────────────── */

function Chip({ ev }: { ev: CalendarEventItem }) {
  const meta = getEventTypeMeta(ev.event_type);
  return (
    <span
      className={`block truncate text-[11px] leading-tight px-1.5 py-0.5 rounded-md ${ev.completed_at ? "line-through opacity-50" : ""}`}
      style={{ background: meta.color, color: meta.textColor }}
      title={`${ev.title}${ev.start_time ? ` · ${ev.start_time.slice(0, 5)}` : ""}`}
    >
      {ev.start_time ? `${ev.start_time.slice(0, 5)} ` : ""}{ev.title}
    </span>
  );
}

export function MonthGrid({
  cursor, byDay, today, onOpenDay,
}: {
  cursor: string; byDay: Map<string, CalendarEventItem[]>; today: string; onOpenDay: (iso: string) => void;
}) {
  const d = fromIso(cursor);
  const cells = monthCells(d.getFullYear(), d.getMonth());
  return (
    <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-3 md:p-4">
      <div className="grid grid-cols-7 mb-1">
        {DAYS_SHORT.map((n) => <div key={n} className="text-center text-[11px] font-bold text-[var(--greek-bronze)] py-1.5">{n}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map(({ iso, inMonth }) => {
          const list = byDay.get(iso) ?? [];
          const holiday = list.some((e) => e.event_type === "vacances");
          const shown = list.filter((e) => e.event_type !== "vacances");
          const isToday = iso === today;
          const dow = (fromIso(iso).getDay() + 6) % 7;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onOpenDay(iso)}
              aria-label={`${longDate(iso)} : ${list.length ? `${list.length} élément${list.length > 1 ? "s" : ""}` : "rien de prévu"}`}
              className={`group min-h-[64px] md:min-h-[104px] rounded-2xl p-1.5 text-left flex flex-col gap-1 border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--greek-blue)]/40 ${
                isToday ? "border-[var(--greek-gold)] bg-[rgba(197,161,72,0.08)]" : "border-transparent hover:border-[rgba(197,161,72,0.35)]"
              } ${!inMonth ? "opacity-40" : ""} ${holiday ? "bg-emerald-50/70" : dow >= 5 && !isToday ? "bg-[var(--greek-cream)]/60" : ""}`}
            >
              <span className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${isToday ? "bg-[var(--greek-gold)] text-[var(--greek-blue)]" : "text-[var(--greek-blue)]"}`}>
                {fromIso(iso).getDate()}
              </span>
              {/* Téléphone : pastilles. Grand écran : titres. */}
              <span className="flex gap-0.5 md:hidden">
                {list.slice(0, 4).map((e) => <span key={e.id} className="w-1.5 h-1.5 rounded-full" style={{ background: getEventTypeMeta(e.event_type).color }} />)}
              </span>
              <span className="hidden md:flex flex-col gap-0.5 min-w-0">
                {holiday && <span className="text-[10px] font-semibold text-emerald-700 truncate">Vacances</span>}
                {shown.slice(0, 3).map((e) => <Chip key={e.id} ev={e} />)}
                {shown.length > 3 && <span className="text-[10px] font-semibold text-[var(--greek-bronze)]">+{shown.length - 3} autre{shown.length - 3 > 1 ? "s" : ""}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function WeekGrid({
  start, byDay, today, onOpenDay, onToggleDone,
}: {
  start: string; byDay: Map<string, CalendarEventItem[]>; today: string; onOpenDay: (iso: string) => void; onToggleDone: (ev: CalendarEventItem) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDaysIso(start, i));
  return (
    <div className="grid grid-cols-1 xl:grid-cols-7 gap-2">
      {days.map((iso, i) => {
        const list = byDay.get(iso) ?? [];
        const isToday = iso === today;
        return (
          <div key={iso} className={`rounded-3xl border p-3 xl:min-h-[320px] flex flex-col gap-2 bg-white ${isToday ? "border-[var(--greek-gold)] shadow-md" : "border-[rgba(197,161,72,0.22)]"}`}>
            <button type="button" onClick={() => onOpenDay(iso)} className="flex items-baseline justify-between gap-2 text-left">
              <span className="text-[11px] font-bold text-[var(--greek-bronze)]">{DAYS_SHORT[i]}</span>
              <span className={`text-lg font-bold ${isToday ? "text-[var(--greek-gold)]" : "text-[var(--greek-blue)]"}`}>{fromIso(iso).getDate()}</span>
            </button>
            {list.length === 0 && <GlassChoice onClick={() => onOpenDay(iso)} shape="row" lite className="flex-1 min-h-[36px] text-xs !text-center">Libre</GlassChoice>}
            {list.map((ev) => {
              const meta = getEventTypeMeta(ev.event_type);
              const tickable = !ev.isVirtual && ["revision", "devoir", "event"].includes(ev.event_type);
              return (
                <div key={ev.id} className={`rounded-xl p-2 text-left border-l-4 bg-[var(--greek-cream)]/60 ${ev.completed_at ? "opacity-60" : ""}`} style={{ borderLeftColor: meta.color }}>
                  <button type="button" onClick={() => onOpenDay(iso)} className="block w-full text-left">
                    <span className="block text-[11px] text-[var(--text-muted)]">{timeLabel(ev)}</span>
                    <span className={`block text-sm font-semibold text-[var(--greek-blue)] ${ev.completed_at ? "line-through" : ""}`}>{ev.title}</span>
                    {ev.ownerName && <span className="block text-[11px] text-[var(--text-muted)]">{ev.ownerName}</span>}
                  </button>
                  {tickable && (
                    <div className="mt-1.5">
                      <GlassButton onClick={() => onToggleDone(ev)} variant="outline" size="sm">
                        <CheckMark className="w-3.5 h-3.5" /> {ev.completed_at ? "Fait" : "Marquer fait"}
                      </GlassButton>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function ListView({ byDay, from, onOpenDay }: { byDay: Map<string, CalendarEventItem[]>; from: string; onOpenDay: (iso: string) => void }) {
  // Un événement sur plusieurs jours (vacances…) n'apparaît qu'une fois : au
  // premier jour visible, avec sa date de fin.
  const to = addDaysIso(from, 90);
  const firstVisible = (ev: CalendarEventItem) => (ev.start_date > from ? ev.start_date : from);
  const rows = new Map<string, CalendarEventItem[]>();
  for (const [iso, list] of byDay) {
    if (iso < from || iso > to) continue;
    const kept = list.filter((ev) => firstVisible(ev) === iso);
    if (kept.length) rows.set(iso, kept);
  }
  const days = [...rows.keys()].sort();
  if (days.length === 0) {
    return (
      <div className="bg-white rounded-[20px] border border-dashed border-[rgba(197,161,72,0.4)] p-10 text-center">
        <Emblem3D kind="calendar" size={72} className="mx-auto mb-3" />
        <p className="text-[var(--text-muted)]">Rien de prévu dans les trois prochains mois.</p>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {days.map((iso) => (
        <button key={iso} type="button" onClick={() => onOpenDay(iso)} className="w-full text-left bg-white rounded-[20px] border border-[rgba(197,161,72,0.22)] shadow-sm p-4 flex gap-4 hover:shadow-md transition-shadow">
          <div className="w-14 shrink-0 text-center">
            <p className="text-[11px] font-bold text-[var(--greek-bronze)]">{MONTHS_SHORT[fromIso(iso).getMonth()]}</p>
            <p className="text-2xl font-bold text-[var(--greek-blue)] leading-none">{fromIso(iso).getDate()}</p>
            <p className="text-[11px] text-[var(--text-muted)]  first-letter:uppercase">{relativeDay(iso).startsWith("dans") || ["aujourd'hui", "demain"].includes(relativeDay(iso)) ? relativeDay(iso) : ""}</p>
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            {(rows.get(iso) ?? []).map((ev) => {
              const meta = getEventTypeMeta(ev.event_type);
              const multi = ev.end_date && ev.end_date > ev.start_date;
              return (
                <p key={ev.id} className={`flex items-center gap-2 text-sm ${ev.completed_at ? "line-through opacity-50" : ""}`}>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: meta.color }} />
                  <span className="text-xs text-[var(--text-muted)] w-24 sm:w-28 shrink-0">{multi ? `jusqu'au ${fromIso(ev.end_date!).getDate()} ${MONTHS_SHORT[fromIso(ev.end_date!).getMonth()]}` : timeLabel(ev)}</span>
                  <span className="font-semibold text-[var(--greek-blue)] min-w-0">{ev.title}</span>
                  {ev.ownerName && <span className="text-xs text-[var(--text-muted)] shrink-0">· {ev.ownerName}</span>}
                </p>
              );
            })}
          </div>
        </button>
      ))}
    </div>
  );
}
