/** Toutes les durées de session, ici et nulle part ailleurs. */

/** Sans activité : prévenance, puis déconnexion. */
export const IDLE_WARN_MS = 14 * 60 * 1000;
export const IDLE_LOGOUT_MS = 15 * 60 * 1000;
/** Signal de présence d'une page ouverte et visible. */
export const PING_EVERY_MS = 2 * 60 * 1000;
/** Côté serveur : le dernier signal peut précéder la dernière activité d'un intervalle. */
export const SERVER_IDLE_MS = IDLE_LOGOUT_MS + PING_EVERY_MS;

/** Durée de validité d'une session 2FA vérifiée sur cet appareil. */
export const TWO_FACTOR_SESSION_TTL_MS = {
  admin: 4 * 60 * 60 * 1000,        // 4h — ré-vérification fréquente pour les comptes admin
  default: 30 * 24 * 60 * 60 * 1000, // 30 jours — "se souvenir de cet appareil" pour parent/enfant
};

export function isIdle(lastActivity: number, limit: number, now = Date.now()): boolean {
  return now - lastActivity >= limit;
}
