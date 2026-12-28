"use client";

import { useCallback, useRef, useState } from "react";
import { useToast } from "@/components/Toast";
import type { CalendarEventItem } from "./calendarUtils";

/** « Toute la famille ». */
export const FAMILY = -1;

interface Data { events: CalendarEventItem[]; globalEvents: CalendarEventItem[]; zone?: string }

async function fetchOwner(id: number) {
  const res = await fetch(`/api/calendar/events?ownerId=${id}`);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Chargement impossible");
  return res.json() as Promise<{ events: CalendarEventItem[]; globalEvents: CalendarEventItem[]; schoolZone: string }>;
}

/** Événements du calendrier affiché : les calendriers déjà vus reviennent tout de suite, les autres gardent
 * l'ancien à l'écran pendant la lecture. */
export function useCalendarData(owners: { id: number; name: string }[], initialOwnerId: number, initial: Required<Data>) {
  const toast = useToast();
  const [ownerId, setOwnerId] = useState(initialOwnerId);
  const [events, setEvents] = useState(initial.events);
  const [globalEvents, setGlobalEvents] = useState(initial.globalEvents);
  const [zone, setZone] = useState(initial.zone);
  const cache = useRef(new Map<number, Data>());
  const selected = useRef(initialOwnerId);
  /** Calendrier auquel appartiennent les événements à l'écran. */
  const shown = useRef(initialOwnerId);
  const latest = useRef(0);

  const apply = useCallback((id: number, data: Data) => {
    shown.current = id;
    setEvents(data.events);
    setGlobalEvents(data.globalEvents);
    if (data.zone) setZone(data.zone);
  }, []);

  const reload = useCallback(async () => {
    const id = selected.current;
    const turn = ++latest.current;
    try {
      let data: Data;
      if (id === FAMILY) {
        const all = await Promise.all(owners.map((o) => fetchOwner(o.id).then((d) => ({ o, d }))));
        data = { events: all.flatMap(({ o, d }) => d.events.map((e) => ({ ...e, ownerName: o.name }))), globalEvents: all[0]?.d.globalEvents ?? [] };
      } else {
        const d = await fetchOwner(id);
        data = { events: d.events, globalEvents: d.globalEvents, zone: d.schoolZone || "C" };
      }
      cache.current.set(id, data);
      // Une réponse en retard (autre calendrier choisi entre-temps) est ignorée.
      if (turn === latest.current) apply(id, data);
    } catch (e) {
      if (turn === latest.current) toast.error((e as Error).message);
    }
  }, [owners, apply, toast]);

  const switchOwner = (id: number) => {
    if (shown.current === selected.current) {
      cache.current.set(shown.current, { events, globalEvents, zone: shown.current === FAMILY ? undefined : zone });
    }
    selected.current = id;
    setOwnerId(id);
    const known = cache.current.get(id);
    if (known) apply(id, known);
    void reload();
  };

  return { ownerId, events, setEvents, globalEvents, zone, setZone, switchOwner, reload };
}
