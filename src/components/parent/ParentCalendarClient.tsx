"use client";

import { endDateLabel } from "@/lib/subscriptionRule";
import { useEffect, useState } from "react";

import PageHero from "@/components/PageHero";
import CalendarApp from "@/components/calendar/CalendarApp";
import type { CalendarEventItem } from "@/components/calendar/calendarUtils";

/** Calendrier du parent : le sien, celui de chaque enfant, ou toute la
 * famille. L'échéance d'abonnement s'ajoute à son propre calendrier. */
export default function ParentCalendarClient({
  parentId, parentName, initialChildren, initialEvents, initialGlobalEvents, initialSchoolZone,
}: {
  parentId: number;
  parentName: string;
  initialChildren: { id: number; first_name: string }[];
  initialEvents: CalendarEventItem[];
  initialGlobalEvents: CalendarEventItem[];
  initialSchoolZone: string;
}) {
  const [subscriptionEvent, setSubscriptionEvent] = useState<CalendarEventItem | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/parent/subscription-details")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const sub = d?.subscription;
        const label = sub?.status === "active" ? endDateLabel(sub) : null;
        if (!alive || !label) return;
        setSubscriptionEvent({
          id: "virtual-subscription",
          title: label.event,
          description: "Échéance de votre formule Educalcul.",
          event_type: "abonnement",
          start_date: String(sub.current_period_end).slice(0, 10),
          isVirtual: true,
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--greek-cream)] pb-16">
      <PageHero
        emblem="calendar"
        title="Calendrier scolaire"
        badge="Parent"
        subtitle="Contrôles, devoirs, révisions et vacances de toute la famille. Cliquez sur un jour pour voir ce qui est prévu."
        back={{ href: "/parent/dashboard", label: "Tableau de bord" }}
      />
      <div className="container mx-auto max-w-7xl px-4">
        <CalendarApp
          role="parent"
          meId={parentId}
          owners={[{ id: parentId, name: parentName }, ...initialChildren.map((c) => ({ id: c.id, name: c.first_name }))]}
          initialOwnerId={parentId}
          initialEvents={initialEvents}
          initialGlobalEvents={initialGlobalEvents}
          initialZone={initialSchoolZone}
          extraEvents={subscriptionEvent ? [subscriptionEvent] : []}
        />
      </div>
    </div>
  );
}
