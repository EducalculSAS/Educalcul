/**
 * Autorisation des tâches planifiées : le secret CRON_SECRET est envoyé dans l'en-tête « Authorization: Bearer … »
 * (Vercel Cron le signe ainsi ; les appels internes de relance le recopient).
 */

/** L'en-tête Authorization attendu pour une requête de tâche planifiée. */
function expectedHeader(): string {
  return `Bearer ${process.env.CRON_SECRET}`;
}

/** Vrai si la requête porte le bon secret (toujours faux si CRON_SECRET n'est pas défini). */
export function isCronRequest(req: Request): boolean {
  return !!process.env.CRON_SECRET && req.headers.get("authorization") === expectedHeader();
}

/**
 * Garde des routes cron : renvoie la réponse d'erreur à retourner telle quelle
 * (500 si le secret n'est pas configuré, 401 si l'en-tête est incorrect), ou null si la requête est autorisée.
 */
export function cronSecretGuard(req: Request): Response | null {
  if (!process.env.CRON_SECRET) return Response.json({ error: "CRON_SECRET not configured" }, { status: 500 });
  if (req.headers.get("authorization") !== expectedHeader()) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

/** En-têtes d'un appel interne vers une route cron (auto-relance). */
export function cronAuthHeader(): { Authorization: string } {
  return { Authorization: expectedHeader() };
}
