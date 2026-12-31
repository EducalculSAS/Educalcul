/** Messages affichables après un retour de Google : l'adresse ne transporte qu'un code, jamais un texte libre. */
export const OAUTH_ERRORS = {
  annule: "Connexion Google annulée.",
  expire: "Connexion Google expirée ou invalide. Recommencez depuis la page de connexion.",
  ferme: "Les inscriptions sont momentanément fermées. Revenez bientôt.",
  echec: "La connexion Google a échoué. Réessayez ou créez un compte.",
} as const;
export type OauthError = keyof typeof OAUTH_ERRORS;

/**
 * Retourne le chemin dashboard selon le rôle. (Pur, utilisé côté client ET
 * dans /api/auth/resolve-destination.)
 */
export function getDashboardPath(role: string | null | undefined): string {
  if (role === "parent") return "/parent/dashboard";
  if (role === "child") return "/child/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/dashboard";
}

/**
 * Destination post-authentification. TOUTE la logique (ban, rôle, inscription
 * incomplète, 2FA) est côté serveur : voir /api/auth/resolve-destination.
 * Le client ne lit plus `users` / `two_factor_*` directement.
 *
 * Retourne :
 *  - "banned"     → rediriger vers /auth/banned
 *  - "incomplete" → compte sans first_name, doit compléter l'inscription
 *  - "no_account" → aucun public.users trouvé
 *  - un path      → rediriger directement là
 * Lève une erreur si la réponse n'arrive pas (réseau, panne) : ce n'est pas un compte absent.
 */
export async function resolveAuthDestination(accessToken?: string): Promise<string> {
  const res = await fetch("/api/auth/resolve-destination", {
    // Juste après un login, le patch fetch global n'a pas toujours encore la
    // session : on passe le jeton explicitement quand l'appelant l'a.
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
  }).catch(() => null);
  if (res?.status === 401) return "no_account";
  if (!res?.ok) throw new Error("Impossible de vérifier votre compte pour le moment. Réessayez.");
  const { dest } = await res.json();
  return typeof dest === "string" ? dest : "no_account";
}
