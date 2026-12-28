import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { A11Y_INIT_SCRIPT } from "@/lib/a11y";
import { seasonInitScript } from "@/lib/season";
import { getSiteSeason } from "@/lib/siteSeason";

/**
 * Script d'initialisation lu en tout début de <head> : applique le thème (clair/sombre), le confort de lecture et le thème de
 * saison AVANT le premier affichage, sans clignotement. Servi comme fichier (et non écrit en ligne dans la page) pour que la CSP
 * puisse interdire les scripts en ligne sans nonce. Le thème de saison est le même pour tout le monde : le réglage du site
 * (choisi dans l'admin) est écrit dans le script, mis en cache (voir les en-têtes).
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const site = await getSiteSeason();
  // Bandeau cookies rendu dans le HTML : masqué avant le premier affichage si le choix est déjà fait (pas de clignotement).
  const consent = `try{if(/(?:^|; )cookie_consent=/.test(document.cookie))document.documentElement.classList.add("has-consent")}catch(e){}`;
  return new Response(`${THEME_INIT_SCRIPT}\n${A11Y_INIT_SCRIPT}\n${seasonInitScript(site)}\n${consent}\n`, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      // Script bloquant : il ne doit jamais attendre le serveur. L'ancienne version est servie tout de suite et rafraîchie
      // en arrière-plan ; si la saison vient de changer, ThemeSync corrige à l'écran.
      "Cache-Control": "public, max-age=60, stale-while-revalidate=86400",
      "Vercel-CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=2592000",
    },
  });
}
