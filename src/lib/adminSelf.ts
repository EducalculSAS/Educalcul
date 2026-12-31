/** Un admin ne doit pas pouvoir se couper l'accès lui-même : ni suppression, ni bannissement, ni rétrogradation. */
export const SELF_ERROR = "Impossible sur votre propre compte : un autre super administrateur doit le faire.";

export function locksSelfOut(change: { role?: string; status?: string; admin_level?: string }): boolean {
  return (
    (change.role !== undefined && change.role !== "admin") ||
    (change.status !== undefined && change.status !== "active") ||
    (change.admin_level !== undefined && change.admin_level !== "super")
  );
}

/** Ne garde que les champs envoyés : une mise à jour partielle n'efface pas les autres. */
export function sentFields<T extends Record<string, unknown>>(fields: T): Partial<T> {
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)) as Partial<T>;
}
