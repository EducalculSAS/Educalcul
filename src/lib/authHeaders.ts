import { supabase } from "@/lib/supabaseClient";

/** En-tête Bearer du jeton de session Supabase (côté navigateur), plus d'éventuels en-têtes supplémentaires. */
export async function authHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  return { Authorization: `Bearer ${session?.access_token || ""}`, ...extra };
}

/** Comme `authHeaders`, avec `Content-Type: application/json`. */
export async function jsonAuthHeaders(): Promise<Record<string, string>> {
  return authHeaders({ "Content-Type": "application/json" });
}
