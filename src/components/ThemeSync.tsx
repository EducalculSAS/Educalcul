"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useSupabaseWhenSession } from "@/lib/supabaseLazy";
import { getMyProfile } from "@/lib/updateMyProfile";
import { IMPERSONATION_MARKER } from "@/lib/impersonationCookie";
import { applyTheme, isTheme, readStoredTheme, syncThemeToPath } from "@/lib/theme";
import { applySiteSeason, normalizeSiteSeason, syncSeasonToPath } from "@/lib/season";

/**
 * Aligne le thème clair / sombre du navigateur sur la préférence du compte à la
 * connexion (un thème choisi sur le téléphone se retrouve sur l'ordinateur).
 * Si le compte n'a encore rien enregistré, le choix fait sur ce navigateur
 * devient sa préférence. Ne fait rien pour un visiteur déconnecté.
 *
 * Le thème de SAISON (Noël, Pâques…) est, lui, le même pour tout le monde : il
 * vient du réglage du site, choisi par un admin (voir src/lib/season.ts). Le
 * script de démarrage l'applique avant l'affichage ; ici, on le relit pour
 * qu'une page restée ouverte suive un changement fait dans l'admin.
 */
export default function ThemeSync() {
  const pathname = usePathname();
  // Navigation sans rechargement : le thème suit la page (sombre seulement en espace connecté).
  useEffect(() => { syncThemeToPath(pathname); syncSeasonToPath(pathname); }, [pathname]);

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const res = await fetch("/api/site-season");
        if (res.ok && alive) applySiteSeason(normalizeSiteSeason(await res.json()));
      } catch { /* hors ligne : on garde le thème de la page */ }
    };
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    void refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVisible); };
  }, []);

  const supabase = useSupabaseWhenSession();
  useEffect(() => {
    if (!supabase) return; // visiteur sans session : rien à synchroniser
    let alive = true;
    const sync = async () => {
      try {
        // Lecture partagée avec la barre de navigation (une seule requête pour le profil).
        const me = await getMyProfile<{ theme_preference?: string }>();
        if (!me || !alive) return;
        if (isTheme(me?.theme_preference)) {
          if (me.theme_preference !== readStoredTheme()) applyTheme(me.theme_preference);
        } else if (readStoredTheme() === "dark" && !document.cookie.includes(IMPERSONATION_MARKER)) {
          // En « connecté en tant que », le thème du navigateur est celui de l'admin : il ne va pas sur le compte.
          void fetch("/api/user/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ theme_preference: "dark" }) });
        }
      } catch { /* hors ligne : on garde le thème local */ }
    };
    supabase.auth.getSession().then(({ data }) => { if (data.session) void sync(); });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => { if (event === "SIGNED_IN") void sync(); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [supabase]);
  return null;
}
