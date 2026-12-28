/**
 * Autorisation des tâches planifiées : le secret CRON_SECRET est envoyé dans l'en-tête « Authorization: Bearer … »
 * (Vercel Cron le signe ainsi).
 */

/** L'en-tête Authorization attendu pour une requête de tâche planifiée. */
function expectedHeader(): string {
  return `Bearer ${process.env.CRON_SECRET}`;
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
