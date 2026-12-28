"use client";

import type { Dispatch, SetStateAction } from "react";
import { useToast } from "@/components/Toast";
import { useConfirm } from "@/components/ConfirmDialog";
import { type CalendarEventItem, eventFromDraft } from "./calendarUtils";
import type { EventDraft } from "./EventEditor";

/** Enregistrer, supprimer, cocher un événement (grand calendrier et mini-calendrier) : affiché tout de suite,
 * remis en l'état avec un message si le serveur refuse. */
export function useEventActions(setEvents: Dispatch<SetStateAction<CalendarEventItem[]>>, reload: () => unknown) {
  const toast = useToast();
  const confirm = useConfirm();

  const send = (url: string, method: string, body?: unknown) =>
    fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
      .then(async (res) => ({ ok: res.ok, data: await res.json().catch(() => ({})) }))
      .catch(() => ({ ok: false, data: {} as { error?: string } }));

  const save = async (editing: CalendarEventItem | null, draft: EventDraft, ownerId: number, ownerName?: string) => {
    const temp = { ...eventFromDraft(draft, ownerId, editing, `tmp-${Date.now()}`), ...(ownerName ? { ownerName } : {}) };
    setEvents((list) => [...list.filter((e) => e.id !== temp.id), temp]);
    const { ok, data } = await send(editing ? `/api/calendar/events/${editing.id}` : "/api/calendar/events", editing ? "PATCH" : "POST", { ...draft, ownerId });
    if (!ok) {
      setEvents((list) => (editing ? list.map((e) => (e.id === editing.id ? editing : e)) : list.filter((e) => e.id !== temp.id)));
      toast.error(data.error || "Enregistrement impossible");
      return;
    }
    toast.success(editing ? "Événement modifié." : draft.repeatWeeks > 1 ? `${draft.repeatWeeks} événements ajoutés.` : "Événement ajouté.");
    const saved: CalendarEventItem[] = (data.events ?? [data.event]).filter(Boolean)
      .map((e: CalendarEventItem) => (ownerName ? { ...e, ownerName } : e));
    setEvents((list) => [...list.filter((e) => e.id !== temp.id && !saved.some((s) => s.id === e.id)), ...saved]);
    void reload();
  };

  const remove = async (ev: CalendarEventItem) => {
    if (!(await confirm(`« ${ev.title} » sera supprimé.`, { title: "Supprimer l'événement ?", confirmLabel: "Supprimer" }))) return;
    setEvents((list) => list.filter((e) => e.id !== ev.id));
    const { ok, data } = await send(`/api/calendar/events/${ev.id}`, "DELETE");
    if (!ok) {
      setEvents((list) => [...list, ev]);
      toast.error(data.error || "Suppression impossible");
      return;
    }
    toast.success("Événement supprimé.");
  };

  const toggleDone = async (ev: CalendarEventItem) => {
    const completed = !ev.completed_at;
    setEvents((list) => list.map((e) => (e.id === ev.id ? { ...e, completed_at: completed ? new Date().toISOString() : null } : e)));
    const { ok } = await send(`/api/calendar/events/${ev.id}`, "PATCH", { completed });
    if (!ok) {
      setEvents((list) => list.map((e) => (e.id === ev.id ? { ...e, completed_at: ev.completed_at } : e)));
      toast.error("Impossible d'enregistrer.");
    } else if (completed) toast.success("Bravo, c'est fait");
  };

  return { save, remove, toggleDone };
}
