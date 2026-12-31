"use client";

import type { Proposal } from "@/components/calendar/AiPlanDialog";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlarmClock, CalendarCheck, Download, Eye, EyeOff, Sparkles } from "lucide-react";
import { useToast } from "@/components/Toast";
import { getEventTypeMeta } from "@/lib/calendarEventTypes";
import { STUDENT_ZONE_OPTIONS } from "@/lib/calendarZones";
import {
  type CalendarEventItem, MONTHS, addDaysIso, daysUntil, fromIso, groupByDay, relativeDay, toIso, todayIso, weekStart,
} from "./calendarUtils";
import DayPanel from "./DayPanel";
import EventEditor, { type EventDraft } from "./EventEditor";
import AiPlanDialog from "./AiPlanDialog";
import { FAMILY, useCalendarData } from "./useCalendarData";
import { useEventActions } from "./useEventActions";
import CalendarToolbar, { type View } from "./CalendarToolbar";
import { ListView, MonthGrid, WeekGrid } from "./CalendarViews";

const FILTERS: { id: string; label: string }[] = [
  { id: "controle", label: "Contrôles" },
  { id: "devoir", label: "Devoirs" },
  { id: "revision", label: "Révisions" },
  { id: "event", label: "Événements" },
  { id: "vacances", label: "Vacances" },
  { id: "abonnement", label: "Abonnement" },
];

/**
 * Calendrier scolaire — le même pour l'élève et le parent.
 * Vues mois / semaine / liste, filtres par type, panneau du jour au clic sur
 * une date, événements à heure précise, répétition hebdomadaire, « fait » à
 * cocher, plan de révision IA validé séance par séance, vue famille pour le
 * parent, compte à rebours du prochain contrôle.
 */
export default function CalendarApp({
  role, meId, owners, initialOwnerId, initialEvents, initialGlobalEvents, initialZone, extraEvents = [],
}: {
  role: "child" | "parent";
  meId: number;
  owners: { id: number; name: string }[];
  initialOwnerId: number;
  initialEvents: CalendarEventItem[];
  initialGlobalEvents: CalendarEventItem[];
  initialZone: string;
  /** Événements calculés (ex. échéance d'abonnement du parent). */
  extraEvents?: CalendarEventItem[];
}) {
  const toast = useToast();
  const isParent = role === "parent";

  const { ownerId, events, setEvents, globalEvents, zone, setZone, switchOwner, reload } = useCalendarData(
    owners, initialOwnerId, { events: initialEvents, globalEvents: initialGlobalEvents, zone: initialZone },
  );
  const { save, remove: deleteEvent, toggleDone } = useEventActions(setEvents, reload);
  const [view, setView] = useState<View>("month");
  const [cursor, setCursor] = useState(todayIso());
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [hideDone, setHideDone] = useState(false);
  const [dayOpen, setDayOpen] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ event: CalendarEventItem | null; date: string } | null>(null);
  const [aiOpen, setAiOpen] = useState(false);

  const ownerName = useCallback((id: number) => owners.find((o) => o.id === id)?.name ?? "", [owners]);
  const studentOwners = owners.filter((o) => o.id !== meId || !isParent);

  // ── Données affichées ──────────────────────────────────────────
  const allEvents = useMemo(() => {
    const holidays = globalEvents.map((g) => ({ ...g, id: `global-${g.id}`, event_type: g.event_type || "vacances", isVirtual: true }));
    const extra = ownerId === meId || ownerId === FAMILY ? extraEvents : [];
    return [...events, ...holidays, ...extra].filter(
      (e) => !hidden.has(e.event_type) && !(hideDone && e.completed_at),
    );
  }, [events, globalEvents, extraEvents, hidden, hideDone, ownerId, meId]);

  const byDay = useMemo(() => groupByDay(allEvents), [allEvents]);
  const today = todayIso();

  const upcoming = useMemo(
    () => events
      .filter((e) => e.start_date >= today && e.start_date <= addDaysIso(today, 14) && !e.completed_at)
      .sort((a, b) => a.start_date.localeCompare(b.start_date) || (a.start_time ?? "").localeCompare(b.start_time ?? ""))
      .slice(0, 8),
    [events, today],
  );
  const nextTest = useMemo(
    () => events.filter((e) => e.event_type === "controle" && e.start_date >= today).sort((a, b) => a.start_date.localeCompare(b.start_date))[0],
    [events, today],
  );
  const week = useMemo(() => {
    const start = weekStart(today);
    const end = addDaysIso(start, 6);
    const revs = events.filter((e) => (e.event_type === "revision" || e.event_type === "devoir") && e.start_date >= start && e.start_date <= end);
    return { done: revs.filter((e) => e.completed_at).length, total: revs.length };
  }, [events, today]);

  // ── Navigation ─────────────────────────────────────────────────
  const d = fromIso(cursor);
  const periodLabel = view === "week"
    ? (() => {
        const s = weekStart(cursor);
        const e = addDaysIso(s, 6);
        const sd = fromIso(s), ed = fromIso(e);
        return sd.getMonth() === ed.getMonth()
          ? `${sd.getDate()} – ${ed.getDate()} ${MONTHS[ed.getMonth()]} ${ed.getFullYear()}`
          : `${sd.getDate()} ${MONTHS[sd.getMonth()].slice(0, 4)}. – ${ed.getDate()} ${MONTHS[ed.getMonth()].slice(0, 4)}. ${ed.getFullYear()}`;
      })()
    : `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const move = (dir: -1 | 1) => {
    if (view === "week") {
      setCursor(addDaysIso(cursor, 7 * dir));
    } else {
      const nd = new Date(d.getFullYear(), d.getMonth() + dir, 1);
      setCursor(toIso(nd.getFullYear(), nd.getMonth(), 1));
    }
  };

  // ── Actions ────────────────────────────────────────────────────
  const canEdit = useCallback(
    (ev: CalendarEventItem) => !ev.isVirtual && (isParent || ev.created_by === meId),
    [isParent, meId],
  );

  const saveEvent = async (draft: EventDraft) => {
    const editing = editor?.event ?? null;
    const target = ownerId === FAMILY ? draft.ownerId : ownerId;
    setEditor(null);
    void save(editing, draft, target, ownerId === FAMILY ? editing?.ownerName ?? ownerName(draft.ownerId) : undefined);
    return true;
  };

  const acceptPlan = async (sessions: Proposal[]): Promise<boolean> => {
    const target = ownerId === FAMILY ? studentOwners[0]?.id : ownerId;
    const res = await fetch("/api/calendar/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ownerId: target, events: sessions.map((s) => ({ ...s, source: "ai" })) }),
    });
    if (!res.ok) {
      toast.error((await res.json().catch(() => ({}))).error || "Ajout impossible");
      return false;
    }
    toast.success(`${sessions.length} séance${sessions.length > 1 ? "s" : ""} de révision ajoutée${sessions.length > 1 ? "s" : ""}.`);
    setAiOpen(false);
    void reload();
    return true;
  };

  const changeZone = async (z: string) => {
    const previous = zone;
    setZone(z);
    const res = await fetch("/api/calendar/zone", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ownerId, zone: z }),
    });
    if (res.ok) void reload();
    else {
      setZone(previous);
      toast.error("Impossible de changer de zone.");
    }
  };

  const exportIcs = async () => {
    const res = await fetch(`/api/calendar/export?ownerId=${ownerId === FAMILY ? meId : ownerId}`);
    if (!res.ok) return toast.error("Export impossible.");
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement("a"), { href: url, download: "educalcul-calendrier.ics" });
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Échap : fermer / flèches : naviguer (quand aucune fenêtre n'est ouverte).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dayOpen || editor || aiOpen) return;
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return;
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const planTarget = isParent ? (ownerId !== meId && ownerId !== FAMILY ? ownerId : null) : meId;
  const courseHref = role === "child" ? (id: number) => `/child/cours/${id}` : undefined;
  const filterOptions = FILTERS.filter((f) => isParent || f.id !== "abonnement");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
      <section className="min-w-0 space-y-4">
        <CalendarToolbar
          view={view}
          onView={setView}
          periodLabel={periodLabel}
          onMove={move}
          owners={isParent && owners.length > 1 ? [...owners.map((o) => ({ id: String(o.id), label: o.id === meId ? "Mon calendrier" : o.name })), { id: String(FAMILY), label: "Toute la famille" }] : null}
          ownerId={String(ownerId)}
          onOwner={(v) => switchOwner(Number(v))}
          onAdd={() => setEditor({ event: null, date: dayOpen ?? (cursor >= today ? cursor : today) })}
          menu={[
            view !== "list" && { label: "Aller à aujourd'hui", icon: CalendarCheck, onSelect: () => setCursor(today) },
            planTarget !== null && { label: "Planifier mes révisions", icon: Sparkles, onSelect: () => setAiOpen(true) },
            { label: hideDone ? "Afficher les faits" : "Masquer les faits", icon: hideDone ? Eye : EyeOff, onSelect: () => setHideDone((v) => !v) },
            { label: "Exporter (.ics)", icon: Download, onSelect: exportIcs },
          ]}
          filters={filterOptions}
          hidden={hidden}
          onToggleFilter={(id) => setHidden((h) => { const n = new Set(h); if (n.has(id)) n.delete(id); else n.add(id); return n; })}
        />

        {/* Vues */}
        <div key={`${view}-${view === "week" ? weekStart(cursor) : cursor.slice(0, 7)}`} className="page-enter">
          {view === "month" && (
            <MonthGrid cursor={cursor} byDay={byDay} today={today} onOpenDay={setDayOpen} />
          )}
          {view === "week" && (
            <WeekGrid start={weekStart(cursor)} byDay={byDay} today={today} onOpenDay={setDayOpen} onToggleDone={toggleDone} />
          )}
          {view === "list" && (
            <ListView byDay={byDay} from={today} onOpenDay={setDayOpen} />
          )}
        </div>
      </section>

      {/* Colonne « à venir » */}
      <aside className="space-y-4 lg:sticky lg:top-[calc(var(--header-h)+1rem)]">
        {nextTest && (
          <div className="rounded-3xl p-5 text-white shadow-md" style={{ background: "linear-gradient(135deg, var(--greek-blue), #1e3a6a)" }}>
            <p className="text-xs font-bold text-[var(--greek-gold)] flex items-center gap-1.5"><AlarmClock className="w-4 h-4" /> Prochain contrôle</p>
            <p className="font-bold text-lg mt-2 leading-snug">{nextTest.title}</p>
            <p className="text-sm text-white/75 mt-1  first-letter:uppercase">{relativeDay(nextTest.start_date)}{nextTest.ownerName ? ` · ${nextTest.ownerName}` : ""}</p>
            <p className="font-[family-name:var(--font-display)] text-4xl font-bold mt-3 tabular-nums">
              J-{Math.max(0, daysUntil(nextTest.start_date))}
            </p>
          </div>
        )}

        <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-5">
          <p className="text-xs font-bold text-[var(--greek-bronze)] mb-3">Cette semaine</p>
          {week.total === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">Aucune révision ni devoir prévu.</p>
          ) : (
            <>
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-sm text-[var(--greek-blue)] font-semibold">Révisions et devoirs faits</span>
                <span className="text-sm font-bold tabular-nums text-[var(--greek-blue)]">{week.done}/{week.total}</span>
              </div>
              <div className="h-2.5 rounded-full bg-[rgba(15,30,58,0.08)] overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all duration-700" style={{ width: `${Math.round((week.done / week.total) * 100)}%` }} />
              </div>
            </>
          )}
        </div>

        <div className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-5">
          <p className="text-xs font-bold text-[var(--greek-bronze)] mb-3">Les 15 prochains jours</p>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">Rien de prévu.</p>
          ) : (
            <ul className="space-y-1">
              {upcoming.map((ev) => {
                const meta = getEventTypeMeta(ev.event_type);
                return (
                  <li key={ev.id}>
                    <button type="button" onClick={() => setDayOpen(ev.start_date)} className="w-full text-left flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-[var(--greek-cream)] transition-colors">
                      <span className="mt-1.5 w-2 h-2 rounded-full shrink-0" style={{ background: meta.color }} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[var(--greek-blue)] truncate">{ev.title}</span>
                        <span className="block text-xs text-[var(--text-muted)]  first-letter:uppercase">
                          {relativeDay(ev.start_date)}{ev.start_time ? ` · ${ev.start_time.slice(0, 5)}` : ""}{ev.ownerName ? ` · ${ev.ownerName}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {isParent && ownerId !== FAMILY && (
          <label className="bg-white rounded-[20px] border border-[rgba(197,161,72,0.25)] shadow-sm p-5 flex items-center justify-between gap-3 text-sm text-[var(--greek-blue)]">
            Zone de vacances
            <select value={zone} onChange={(e) => changeZone(e.target.value)} className="py-1.5 px-3 rounded-xl text-sm">
              {STUDENT_ZONE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        )}
      </aside>

      {dayOpen && (
        <DayPanel
          date={dayOpen}
          events={byDay.get(dayOpen) ?? []}
          onClose={() => setDayOpen(null)}
          onChangeDate={setDayOpen}
          onAdd={() => setEditor({ event: null, date: dayOpen })}
          onEdit={(ev) => setEditor({ event: ev, date: ev.start_date })}
          onDelete={deleteEvent}
          onToggleDone={toggleDone}
          canEdit={canEdit}
          courseHref={courseHref}
        />
      )}
      {editor && (
        <EventEditor
          event={editor.event}
          date={editor.date}
          isParent={isParent}
          owners={ownerId === FAMILY ? owners : undefined}
          defaultOwnerId={ownerId === FAMILY ? meId : ownerId}
          onClose={() => setEditor(null)}
          onSave={saveEvent}
        />
      )}
      {aiOpen && planTarget && (
        <AiPlanDialog
          studentName={isParent ? ownerName(planTarget) : "moi"}
          childId={isParent ? planTarget : undefined}
          onClose={() => setAiOpen(false)}
          onAccept={acceptPlan}
        />
      )}
    </div>
  );
}
