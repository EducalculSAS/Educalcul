/** Lance un import dynamique quand le navigateur est au repos (après l'affichage), pour qu'il soit prêt au premier clic. */
export function preloadWhenIdle(load: () => Promise<unknown>): () => void {
  if (typeof window === "undefined") return () => {};
  const run = () => { void load().catch(() => {}); };
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(run, { timeout: 4000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(run, 1500);
  return () => clearTimeout(id);
}
