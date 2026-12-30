"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { STATE_LABELS, type SubscriberState } from "@/lib/subscriberStatus";
import { CARD, FIELD, SECTION_TITLE } from "../shared";
import type { AdminPlan } from "../types";
import SubscriberList from "./SubscriberList";
import { countRows, filterRows, toCsv, type Filters, type Row, type SortKey } from "./subscriberList";
import type { SubscriberActions } from "./useSubscribers";

function download(rows: Row[]) {
  const url = URL.createObjectURL(new Blob(["﻿" + toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "abonnements.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function SubscribersTab({ rows, plans, actions, parents, filters, onFilters }: {
  rows: Row[];
  plans: AdminPlan[];
  actions: SubscriberActions;
  parents: number;
  filters: Filters;
  onFilters: (f: Filters) => void;
}) {
  const [sort, setSort] = useState<SortKey>("recent");
  const shown = filterRows(rows, filters, sort);
  const kinds = countRows(rows);
  const scoped = filterRows(rows, { ...filters, state: "tous" }, sort);
  const set = (patch: Partial<Filters>) => onFilters({ ...filters, ...patch });
  const without = Math.max(0, parents - rows.filter((r) => r.access && r.user?.role === "parent").length);

  return (
    <section className={CARD}>
      <h2 className={SECTION_TITLE}><Emblem3D kind="family" size={28} float={false} />Abonnés</h2>
      <p className="text-sm text-gray-500 mt-1">
        {kinds.payant} payant{kinds.payant > 1 ? "s" : ""} · {kinds.essai} en essai · {kinds.offert} offert{kinds.offert > 1 ? "s" : ""} · {without} parent{without > 1 ? "s" : ""} sans abonnement en cours
      </p>
      <div className="mt-4 flex flex-col sm:flex-row gap-2">
        <input type="search" value={filters.query} onChange={(e) => set({ query: e.target.value })} className={FIELD} placeholder="Nom ou e-mail" aria-label="Rechercher un abonné" />
        <select value={filters.planIds.join(",")} onChange={(e) => set({ planIds: e.target.value ? e.target.value.split(",") : [] })} className={`${FIELD} sm:w-56`} aria-label="Formule">
          <option value="">Toutes les formules</option>
          {filters.planIds.length > 1 && <option value={filters.planIds.join(",")}>Plusieurs formules</option>}
          {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" data-glass-alone="">
        {(["tous", ...Object.keys(STATE_LABELS)] as (SubscriberState | "tous")[]).map((s) => (
          <GlassChoice key={s} tone={filters.state === s ? "on" : "idle"} onClick={() => set({ state: s })} className="px-3 py-1.5 text-xs">
            {s === "tous" ? "Tous" : STATE_LABELS[s]} {s === "tous" ? scoped.length : scoped.filter((r) => r.state === s).length}
          </GlassChoice>
        ))}
      </div>
      <div className="my-3 flex flex-wrap items-center justify-between gap-2">
        <GlassSegmentedControl className="max-w-full" size="sm" options={[{ id: "recent", label: "Récents" }, { id: "end", label: "Fin proche" }, { id: "name", label: "Nom" }]} value={sort} onChange={(v) => setSort(v as SortKey)} />
        <GlassButton size="sm" variant="outline" disabled={!shown.length} onClick={() => download(shown)}><Download size={16} /><span>Exporter ({shown.length})</span></GlassButton>
      </div>
      <SubscriberList rows={shown} plans={plans} actions={actions} listKey={`${filters.state}|${filters.planIds}|${filters.query}|${sort}`} />
    </section>
  );
}
