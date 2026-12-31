/**
 * Toutes les lignes d'une requête, par pages de 1000 : PostgREST plafonne
 * silencieusement un select à 1000 lignes (bug déjà rencontré deux fois sur ce
 * projet — dossiers qui semblaient vides).
 */
export async function selectAllPages<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const size = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < size) break;
  }
  return rows;
}

/** Comme `selectAllPages` pour un filtre `.in()` : les identifiants partent par paquets (une longue liste fait une URL refusée). */
export async function selectByIds<I, T>(
  ids: I[],
  page: (part: I[], from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const part = ids.slice(i, i + 200);
    rows.push(...(await selectAllPages((from, to) => page(part, from, to))));
  }
  return rows;
}
