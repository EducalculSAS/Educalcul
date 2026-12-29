/**
 * Une seule ligne par « appareil • navigateur » (le libellé) : un cookie effacé ou une mise à jour du navigateur avait
 * laissé plusieurs lignes en base. Le user-agent ne sert pas de clé, il change à chaque version. `rows` est trié du
 * plus récent au plus ancien ; `otherIds` = ce qu'on peut déconnecter sans toucher l'appareil en cours.
 */
export function groupDevices<T extends { id: string; label: string | null; is_current: boolean }>(rows: T[]) {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(row.label || "", [...(groups.get(row.label || "") || []), row]);
  return [...groups.values()].map((list) => ({
    ...list[0],
    is_current: list.some((x) => x.is_current),
    ids: list.map((x) => x.id),
    otherIds: list.filter((x) => !x.is_current).map((x) => x.id),
  }));
}
