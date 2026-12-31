import "server-only";
import { selectAllPages } from "@/lib/selectAllPages";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { subscriberStatus, type SubscriptionRow } from "@/lib/subscriberStatus";

export interface Subscriber extends SubscriptionRow {
  id: number;
  plan_id: string;
  created_at: string | null;
  user: { id: number; first_name: string | null; last_name: string | null; email: string | null; role: string } | null;
  children: number;
}

/** « Abonnés payants » des tableaux de bord : même règle qu'Admin > Abonnements (ni offerts, ni essais, ni échus). */
export async function countPayingSubscribers(): Promise<number> {
  const [subs, plans] = await Promise.all([
    selectAllPages<SubscriptionRow & { plan_id: string }>((from, to) =>
      supabaseAdmin
        .from("subscriptions")
        .select("plan_id, status, current_period_start, current_period_end, stripe_subscription_id, cancel_at_period_end, has_paid")
        .order("id")
        .range(from, to),
    ),
    supabaseAdmin.from("subscription_plans").select("id, price, trial_days"),
  ]);
  if (plans.error) throw plans.error;
  const byId = new Map((plans.data ?? []).map((p) => [String(p.id), p]));
  return subs.filter((s) => subscriberStatus(s, byId.get(String(s.plan_id))).kind === "payant").length;
}

type UserRow = NonNullable<Subscriber["user"]> & { auth_id: string };

/** Tous les abonnements, quel que soit leur état, avec le compte et son nombre d'enfants. */
export async function fetchAdminSubscribers(): Promise<{ subscribers: Subscriber[]; parents: number }> {
  const [subs, children, parents] = await Promise.all([
    selectAllPages<Omit<Subscriber, "user" | "children"> & { user_id: string | null }>((from, to) =>
      supabaseAdmin
        .from("subscriptions")
        .select("id, user_id, plan_id, status, created_at, current_period_start, current_period_end, stripe_subscription_id, cancel_at_period_end, has_paid")
        .order("id")
        .range(from, to),
    ),
    selectAllPages<{ parent_id: number | null }>((from, to) =>
      supabaseAdmin.from("users").select("parent_id").eq("role", "child").not("parent_id", "is", null).order("id").range(from, to),
    ),
    supabaseAdmin.from("users").select("id", { count: "exact", head: true }).eq("role", "parent"),
  ]);

  const ids = [...new Set(subs.map((s) => s.user_id).filter((id): id is string => !!id))];
  const chunks = Array.from({ length: Math.ceil(ids.length / 300) }, (_, i) => ids.slice(i * 300, (i + 1) * 300));
  const results = await Promise.all(chunks.map((c) => supabaseAdmin.from("users").select("id, auth_id, first_name, last_name, email, role").in("auth_id", c)));
  const users = new Map<string, UserRow>();
  for (const { data, error } of results) {
    if (error) throw error;
    for (const u of (data ?? []) as UserRow[]) users.set(u.auth_id, u);
  }
  const counts = new Map<number, number>();
  for (const { parent_id } of children) if (parent_id) counts.set(parent_id, (counts.get(parent_id) ?? 0) + 1);

  return {
    parents: parents.count ?? 0,
    subscribers: subs.map(({ user_id, ...sub }) => {
      const u = user_id ? users.get(user_id) : undefined;
      return {
        ...sub,
        user: u ? { id: u.id, first_name: u.first_name, last_name: u.last_name, email: u.email, role: u.role } : null,
        children: u ? (counts.get(u.id) ?? 0) : 0,
      };
    }),
  };
}
