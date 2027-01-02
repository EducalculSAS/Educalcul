import { revalidatePath } from "next/cache";

/**
 * Pages publiques générées à l'avance (ISR) et rafraîchies au plus toutes les 6 h.
 * Chaque régénération coûte 1 à 3 s de temps de calcul Vercel (4 h/mois offertes) : on laisse donc la durée longue et
 * on rafraîchit à la demande (ici) dès que l'admin modifie ce qu'elles affichent (formules, tarifs, avis, programmes,
 * ouverture des inscriptions).
 */
export const PUBLIC_PAGES = [
  "/", "/tarifs", "/offres", "/a-propos", "/faq", "/programmes",
  // Boutons d'inscription (drapeau `signups`).
  "/methode-pedagogique", "/calia-tuteur-ia-maths", "/sitemap.xml", "/programmes/[niveau]",
  "/calcul-mental", "/calcul-mental/tables", "/calcul-mental/tables/[n]", "/calcul-mental/carres", "/calcul-mental/cubes",
  "/calcul-mental/nombres-premiers", "/calcul-mental/entrainement",
] as const;

export function revalidatePublicPages(): void {
  for (const path of PUBLIC_PAGES) {
    // Route dynamique : Next demande le type « page » pour rafraîchir toutes ses variantes.
    try { revalidatePath(path, path.includes("[") ? "page" : undefined); } catch { /* hors contexte de requête (tests) : sans effet */ }
  }
}
