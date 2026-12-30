export const CARD = "bg-white rounded-[20px] p-4 sm:p-6 shadow-sm border border-[rgba(197,161,72,0.25)]";
export const SECTION_TITLE = "text-xl font-bold text-[var(--greek-blue)] flex items-center gap-2";
export const FIELD = "w-full px-4 py-2.5 rounded-xl border border-[rgba(197,161,72,0.25)] bg-white text-sm";
export const LABEL = "block text-xs font-semibold text-gray-600 mb-1.5";

export const frDay = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "numeric" }) : "sans fin";

/** Appel JSON : jamais d'exception, l'erreur du serveur est rendue telle quelle. */
export async function send<T = Record<string, unknown>>(url: string, method: string, body?: unknown): Promise<{ data: T; error: null } | { data: null; error: string }> {
  try {
    const res = await fetch(url, { method, ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });
    const data = await res.json().catch(() => ({}));
    return res.ok ? { data: data as T, error: null } : { data: null, error: (data as { error?: string }).error || "Le serveur a refusé." };
  } catch {
    return { data: null, error: "Serveur injoignable." };
  }
}
