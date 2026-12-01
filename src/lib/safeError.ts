/**
 * Safe error handling to prevent information disclosure
 * Always returns generic messages to client, logs full errors server-side
 */


/**
 * Sanitize error message to prevent leaking database schema or sensitive info
 */
export function sanitizeErrorMessage(message: string): string {
  // Remove PostgreSQL error details
  if (message.includes("duplicate key") || message.includes("unique")) {
    return "This resource already exists";
  }
  if (message.includes("foreign key")) {
    return "Invalid reference";
  }
  if (message.includes("not found")) {
    return "Resource not found";
  }

  // Return generic message for any other database error
  return "Operation failed";
}

/**
 * Supabase Auth refuse de créer ou de modifier un compte dont l'adresse e-mail existe déjà (code « email_exists », HTTP 422).
 * Son message anglais ne contient aucun des mots que `sanitizeErrorMessage` reconnaît : sans ce test, il devenait « Operation
 * failed » à l'écran, et personne ne pouvait comprendre qu'il fallait changer d'adresse.
 */
export function isEmailTakenError(e: unknown): boolean {
  if (!e || typeof e !== "object") return false;
  const { code, message } = e as { code?: unknown; message?: unknown };
  return code === "email_exists" || (typeof message === "string" && /already (been )?registered/i.test(message));
}

/** Message lisible d'une erreur interceptée (`catch (e: unknown)`) : `Error.message`, sinon le texte, sinon `fallback`. */
export function errMessage(e: unknown, fallback = ""): string {
  if (e instanceof Error) return e.message;
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string") return (e as { message: string }).message;
  return fallback;
}
