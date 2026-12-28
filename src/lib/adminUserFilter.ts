type Filterable = { first_name?: string | null; last_name?: string | null; email?: string | null; role: string; status: string };

/** Liste admin des utilisateurs : tout se filtre dans le navigateur, la liste chargée étant complète. */
export function filterAdminUsers<T extends Filterable>(users: T[], { search, role, status }: { search: string; role: string; status: string }): T[] {
  const s = search.toLowerCase();
  return users.filter(
    (u) =>
      (role === "all" || u.role === role) &&
      (status === "all" || u.status === status) &&
      [u.first_name, u.last_name, u.email].some((v) => (v?.toLowerCase() || "").includes(s)),
  );
}
