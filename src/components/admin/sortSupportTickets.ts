/** Ordre de la liste des tickets actifs (admin) : demandes prioritaires encore ouvertes, puis les autres demandes
 * ouvertes, puis les répondues et les résolues ; à rang égal, la plus récemment mise à jour d'abord. */
export function sortActiveTickets<T extends { status: string; priority: string | null; updated_at: string }>(tickets: T[]): T[] {
  const rank = (t: T) => {
    if (t.status === "Résolu") return 3;
    if (t.status === "Répondu") return 2;
    return t.priority === "high" ? 0 : 1;
  };
  return [...tickets].sort((a, b) => rank(a) - rank(b) || new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
}
