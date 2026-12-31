/** Modèle dont le contenu est calculé par le cron (lib/weeklyReport.ts) : ni envoi manuel ni suppression. */
export const WEEKLY_REPORT_KEY = "weekly_report";

/** Variables proposées à l'admin pour un envoi aux parents (campagne ou message). */
export function fillParentVariables(
  text: string,
  r: { email: string; first_name?: string | null; last_name?: string | null },
): string {
  const values: Record<string, string> = {
    firstName: r.first_name || "Utilisateur",
    name: [r.first_name, r.last_name].filter(Boolean).join(" ") || "Utilisateur",
    email: r.email,
  };
  return text.replace(/\{\{(firstName|name|email)\}\}/g, (_, key) => values[key]);
}
