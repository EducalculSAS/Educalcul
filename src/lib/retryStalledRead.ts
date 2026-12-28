/** Une lecture en base répond en moins d'une seconde : au-delà, la connexion est presque toujours restée muette. */
const STALLED_AFTER_MS = 5_000;

/**
 * `fetch` du client Supabase du serveur. Une connexion muette bloquait la page jusqu'à la limite de Vercel (30 s) :
 * la lecture est abandonnée puis relancée une fois, sans limite. Jamais une écriture : elle pourrait être faite deux fois.
 */
export async function retryStalledRead(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  if (method !== "GET" && method !== "HEAD") return fetch(input, init);

  const stalled = new AbortController();
  const timer = setTimeout(() => stalled.abort(), STALLED_AFTER_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, stalled.signal]) : stalled.signal;
  try {
    return await fetch(input, { ...init, signal });
  } catch (error) {
    if (!stalled.signal.aborted || init?.signal?.aborted) throw error;
    console.warn("[base] lecture sans réponse, relancée");
    return fetch(input, init);
  } finally {
    clearTimeout(timer);
  }
}
