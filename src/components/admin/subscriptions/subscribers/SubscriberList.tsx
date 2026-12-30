"use client";

import { useState } from "react";
import ProgressiveList from "@/components/ui/ProgressiveList";
import Emblem3D from "@/components/Emblem3D";
import { frDay } from "../shared";
import type { AdminPlan } from "../types";
import StateBadge from "./StateBadge";
import SubscriberDialog from "./SubscriberDialog";
import type { Row } from "./subscriberList";
import type { SubscriberActions } from "./useSubscribers";

/** Lignes d'abonnés ; toucher une ligne ouvre sa fiche. */
export default function SubscriberList({ rows, plans, actions, listKey }: { rows: Row[]; plans: AdminPlan[]; actions: SubscriberActions; listKey: string }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [opened, setOpened] = useState<Row | null>(null);
  // La fiche reste ouverte même si l'abonné sort du filtre.
  const current = rows.find((r) => r.id === openId) ?? opened;

  if (!rows.length && openId === null) {
    return <div className="text-center py-12 text-gray-400"><Emblem3D kind="family" size={72} className="mx-auto mb-3" /><p>Aucun abonnement à afficher</p></div>;
  }
  return (
    <>
      <ul className="divide-y divide-[rgba(197,161,72,0.2)]">
        <ProgressiveList key={listKey} items={rows}>
          {(r) => (
            <li key={r.id}>
              <button type="button" onClick={() => { setOpenId(r.id); setOpened(r); }} className="w-full flex items-center gap-3 py-3 text-left hover:bg-gray-50 rounded-lg px-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-sm text-gray-800 truncate">{r.name}</span>
                  <span className="block text-xs text-gray-500 truncate">{r.plan?.name ?? "Formule inconnue"} · {r.user?.email}</span>
                </span>
                <span className="hidden sm:block text-xs text-gray-500 shrink-0">{r.current_period_end ? `fin ${frDay(r.current_period_end)}` : "sans fin"}</span>
                <StateBadge state={r.state} />
              </button>
            </li>
          )}
        </ProgressiveList>
      </ul>
      {openId !== null && current && <SubscriberDialog key={current.id} row={current} plans={plans} actions={actions} onClose={() => setOpenId(null)} />}
    </>
  );
}
