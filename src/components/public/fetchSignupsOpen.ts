import { supabaseAdmin } from "@/lib/supabaseClient";

/**
 * Les inscriptions sont-elles ouvertes (drapeau `signups`, admin > Fonctionnalités) ? Pour les pages publiques en ISR :
 * lecture par le client serveur, SANS `cache: "no-store"` (featureFlags.ts, fait pour le proxy, rendrait la page
 * dynamique). La page est régénérée dès que l'admin change le drapeau (revalidatePublicPages). Base illisible : ouvert.
 */
export async function fetchSignupsOpen(): Promise<boolean> {
  try {
    const { data } = await supabaseAdmin.from("feature_flags").select("enabled").eq("key", "signups").maybeSingle();
    return data?.enabled !== false;
  } catch {
    return true;
  }
}
