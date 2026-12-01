/**
 * Réglage du thème du site (voir src/lib/season.ts), lu en base (app_settings, clé « site_season »). Requête REST directe (pas
 * le client supabase-js) et cache mémoire de 10 s : un changement fait dans l'admin se propage en quelques secondes, sans requête
 * à chaque page. Base injoignable ou réglage absent : le réglage d'origine (Automatique, calendrier habituel) — le thème ne doit
 * jamais faire tomber le site.
 */
import { DEFAULT_SITE_SEASON, normalizeSiteSeason, type SiteSeason } from "@/lib/season";

export const SITE_SEASON_KEY = "site_season";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE!;
const TTL_MS = 10_000;

let cache: { value: SiteSeason; expiresAt: number } | null = null;
let inflight: Promise<SiteSeason> | null = null;

export async function getSiteSeason(): Promise<SiteSeason> {
  if (cache && cache.expiresAt > Date.now()) return cache.value;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/app_settings?select=value&key=eq.${SITE_SEASON_KEY}`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(String(res.status));
      const rows: { value: unknown }[] = await res.json();
      const value = rows[0] ? normalizeSiteSeason(rows[0].value) : DEFAULT_SITE_SEASON;
      cache = { value, expiresAt: Date.now() + TTL_MS };
      return value;
    } catch {
      return cache?.value ?? DEFAULT_SITE_SEASON;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/** Vide le cache de CETTE instance (après une modification depuis l'admin). */
export function invalidateSiteSeasonCache() {
  cache = null;
}
