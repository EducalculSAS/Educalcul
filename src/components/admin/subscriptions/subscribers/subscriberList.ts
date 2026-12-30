import type { Subscriber } from "@/lib/adminSubscribers";
import { STATE_LABELS, subscriberStatus, type SubscriberState, type SubscriberStatus } from "@/lib/subscriberStatus";
import { frDay } from "../shared";
import type { AdminPlan } from "../types";

export type Row = Subscriber & SubscriberStatus & { plan: AdminPlan | undefined; name: string };
export type SortKey = "name" | "end" | "recent";

export interface Filters {
  query: string;
  state: SubscriberState | "tous";
  planIds: string[];
}

export function toRows(subscribers: Subscriber[], plans: AdminPlan[]): Row[] {
  const byId = new Map(plans.map((p) => [String(p.id), p]));
  return subscribers.map((s) => {
    const plan = byId.get(String(s.plan_id));
    const name = [s.user?.first_name, s.user?.last_name].filter(Boolean).join(" ") || s.user?.email || "Compte introuvable";
    return { ...s, ...subscriberStatus(s, plan), plan, name };
  });
}

/** Payants, essais et offerts sont comptés à part : un abonnement offert n'est pas un client. */
export function countRows(rows: Row[]) {
  const counts = { payant: 0, essai: 0, offert: 0 };
  for (const r of rows) if (r.kind) counts[r.kind]++;
  return counts;
}

/** Abonnés ayant accès aujourd'hui, par formule. */
export function countByPlan(rows: Row[]) {
  const map = new Map<string, number>();
  for (const r of rows) if (r.access) map.set(String(r.plan_id), (map.get(String(r.plan_id)) ?? 0) + 1);
  return map;
}

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function filterRows(rows: Row[], { query, state, planIds }: Filters, sort: SortKey): Row[] {
  const q = norm(query.trim());
  const end = (r: Row) => (r.current_period_end ? Date.parse(r.current_period_end) : Infinity);
  return rows
    .filter((r) => (state === "tous" || r.state === state) && (!planIds.length || planIds.includes(String(r.plan_id))) && (!q || norm(`${r.name} ${r.user?.email ?? ""}`).includes(q)))
    .sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name, "fr") : sort === "end" ? end(a) - end(b) : (b.created_at ?? "").localeCompare(a.created_at ?? ""));
}

/** Export tableur (point-virgule, pour Excel en français). Une cellule commençant par =+-@ serait lue comme une formule. */
export function toCsv(rows: Row[]): string {
  const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const lines = rows.map((r) => [r.name, r.user?.email ?? "", r.plan?.name ?? r.plan_id, STATE_LABELS[r.state], frDay(r.current_period_end), String(r.children)]);
  return [["Nom", "E-mail", "Formule", "État", "Fin de période", "Enfants"], ...lines].map((l) => l.map(cell).join(";")).join("\r\n");
}
