import { randomBytes, timingSafeEqual } from "crypto";

/** Cookie qui lie le retour de Google au navigateur qui a lancé la connexion (protection « login CSRF »). */
export const GOOGLE_STATE_COOKIE = "g_oauth_state";
export const GOOGLE_STATE_MAX_AGE_S = 600;

export function newGoogleState(): string {
  return randomBytes(32).toString("base64url");
}

/** Vrai seulement si le `state` renvoyé par Google est identique à celui posé dans le cookie (comparaison à temps constant). */
export function googleStateMatches(cookieValue: string | undefined | null, stateParam: string | null): boolean {
  if (!cookieValue || !stateParam) return false;
  const a = Buffer.from(cookieValue);
  const b = Buffer.from(stateParam);
  return a.length === b.length && a.length >= 32 && timingSafeEqual(a, b);
}
