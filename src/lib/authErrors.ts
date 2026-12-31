import { isEmailTakenError } from "@/lib/safeError";
import { EMAIL_TAKEN_ON_CREATE_MESSAGE, EMAIL_TAKEN_ON_EDIT_MESSAGE, USERNAME_TAKEN_MESSAGE } from "@/lib/childEmail";

/**
 * Erreurs de Supabase Auth (création ou modification du compte d'un enfant) traduites pour la personne qui les lit.
 * Avant, toutes ressortaient en « Operation failed » : la parente n'avait aucun moyen de comprendre quoi corriger.
 * Le détail technique reste dans les journaux du serveur ; ici, seulement ce que la personne peut comprendre et faire.
 */

export interface AuthFailure {
  message: string;
  status: number;
}

/** Erreur imprévue ou panne passagère : rien à corriger côté parent, on l'invite à réessayer. */
export const AUTH_UNAVAILABLE_MESSAGE =
  "Le compte n'a pas pu être enregistré pour le moment. Réessayez dans quelques minutes ; si le problème continue, contactez-nous.";

/** Le profil (table users) n'a pas pu être enregistré après la création du compte. */
export const PROFILE_FAILED_MESSAGE = "Le profil n'a pas pu être enregistré pour le moment. Réessayez dans quelques minutes ; si le problème continue, contactez-nous.";

/** Toute autre erreur imprévue d'une route de gestion des enfants. */
export const GENERIC_FAILURE_MESSAGE = "Une erreur est survenue. Réessayez dans quelques minutes ; si le problème continue, contactez-nous.";

/** true pour une erreur levée par Supabase Auth (et pas par la base de données ou le code). */
export function isAuthApiError(e: unknown): boolean {
  return typeof e === "object" && e !== null && "__isAuthError" in e;
}

const CODES: Record<string, AuthFailure> = {
  weak_password: { message: "Ce mot de passe est trop faible : choisissez-en un plus long et plus difficile à deviner.", status: 400 },
  same_password: { message: "Le nouveau mot de passe doit être différent de l'ancien.", status: 400 },
  email_address_invalid: { message: "Cette adresse e-mail n'est pas valide.", status: 400 },
  validation_failed: { message: "Certaines informations ne sont pas valides : vérifiez le pseudo, l'adresse e-mail et le mot de passe.", status: 400 },
  bad_json: { message: "Certaines informations ne sont pas valides : vérifiez le pseudo, l'adresse e-mail et le mot de passe.", status: 400 },
  over_request_rate_limit: { message: "Trop de tentatives, réessayez dans quelques minutes.", status: 429 },
  over_email_send_rate_limit: { message: "Trop de tentatives, réessayez dans quelques minutes.", status: 429 },
  signup_disabled: { message: "La création de comptes est momentanément indisponible. Réessayez plus tard.", status: 503 },
  email_provider_disabled: { message: "La création de comptes est momentanément indisponible. Réessayez plus tard.", status: 503 },
  user_not_found: { message: "Ce compte est introuvable. Rechargez la page et réessayez.", status: 404 },
  user_banned: { message: "Ce compte est suspendu.", status: 403 },
};

/** Messages de Supabase Auth côté navigateur (anglais) traduits ; un message déjà français du site est gardé tel quel. */
export function authErrorText(e: unknown, fallback: string): string {
  const { code, message } = (e ?? {}) as { code?: unknown; message?: unknown };
  if (isEmailTakenError(e)) return "Cette adresse e-mail est déjà utilisée.";
  const known = CLIENT_CODES[String(code)] ?? CODES[String(code)]?.message;
  if (known) return known;
  const text = typeof message === "string" ? message : typeof e === "string" ? e : "";
  const found = CLIENT_TEXTS.find(([pattern]) => pattern.test(text));
  if (found) return found[1];
  return isAuthApiError(e) ? fallback : text || fallback;
}

const CLIENT_CODES: Record<string, string> = {
  invalid_credentials: "Email/identifiant ou mot de passe incorrect.",
  email_not_confirmed: "Adresse email non confirmée. Vérifiez votre boîte de réception.",
  single_identity_not_deletable: "Google est votre seul moyen de connexion : il ne peut pas être délié.",
  identity_already_exists: "Ce compte Google est déjà lié à un autre compte.",
  manual_linking_disabled: "La liaison avec Google est indisponible pour le moment.",
  otp_expired: "Ce lien a expiré ou a déjà été utilisé. Refaites une demande.",
};

const CLIENT_TEXTS: [RegExp, string][] = [
  [/invalid login credentials/i, CLIENT_CODES.invalid_credentials],
  [/email not confirmed/i, CLIENT_CODES.email_not_confirmed],
  [/too many requests|rate limit/i, "Trop de tentatives. Réessayez dans quelques minutes."],
  [/failed to fetch|networkerror|load failed/i, "Connexion au serveur impossible. Vérifiez votre réseau et réessayez."],
];

/**
 * Message et code HTTP à renvoyer pour une erreur de Supabase Auth.
 * `context` : « create » (ajout d'un enfant) ou « edit » (changement de l'e-mail ou du mot de passe) ;
 * `emailGiven` : une adresse e-mail a été saisie (sinon, l'adresse technique dérivée du pseudo est celle qui existe déjà).
 */
export function describeAuthError(e: unknown, opts: { context: "create" | "edit"; emailGiven?: boolean }): AuthFailure {
  if (isEmailTakenError(e) || (e as { code?: unknown } | null)?.code === "user_already_exists") {
    if (opts.context === "edit") return { message: EMAIL_TAKEN_ON_EDIT_MESSAGE, status: 409 };
    return { message: opts.emailGiven ? EMAIL_TAKEN_ON_CREATE_MESSAGE : USERNAME_TAKEN_MESSAGE, status: 409 };
  }
  const code = typeof (e as { code?: unknown } | null)?.code === "string" ? (e as { code: string }).code : "";
  const known = CODES[code];
  if (known) return known;
  const httpStatus = Number((e as { status?: unknown } | null)?.status);
  if (httpStatus === 429) return CODES.over_request_rate_limit;
  // Erreur imprévue (code inconnu) ou panne passagère de l'authentification (délai dépassé, service indisponible).
  return { message: AUTH_UNAVAILABLE_MESSAGE, status: httpStatus >= 400 && httpStatus < 500 ? 400 : 503 };
}
