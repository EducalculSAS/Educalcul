/** Compte suspendu ? Une suspension temporaire échue ne compte plus, même avant le ménage du matin. */
export function isBanned(row: { status?: string | null; ban_reason?: string | null; ban_until?: string | null }): boolean {
  if (row.ban_until && Date.parse(row.ban_until) <= Date.now()) return false;
  return row.status === "inactive" || !!row.ban_reason;
}
