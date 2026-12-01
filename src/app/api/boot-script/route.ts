import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { A11Y_INIT_SCRIPT } from "@/lib/a11y";
import { seasonInitScript } from "@/lib/season";
import { getSiteSeason } from "@/lib/siteSeason";

/**
 * Script d'initialisation lu en tout début de <head> : applique le thème (clair/sombre), le confort de lecture et le thème de
 * saison AVANT le premier affichage, sans clignotement. Servi comme fichier (et non écrit en ligne dans la page) pour que la CSP
 * puisse interdire les scripts en ligne sans nonce. Le thème de saison est le même pour tout le monde : le réglage du site
 * (choisi dans l'admin) est écrit dans le script, mis en cache une minute (un changement se voit dans la minute qui suit).
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const site = await getSiteSeason();
  return new Response(`${THEME_INIT_SCRIPT}\n${A11Y_INIT_SCRIPT}\n${seasonInitScript(site)}\n`, {
    headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "public, max-age=30, s-maxage=30, stale-while-revalidate=300" },
  });
}
