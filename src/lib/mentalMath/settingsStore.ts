import { supabaseAdmin } from "@/lib/supabaseClient";
import { normalizeSettings, SETTINGS_KEY, type MentalMathSettings } from "./settings";

/** Lu par le client serveur, sans `no-store` : les pages publiques restent en ISR. Base illisible : réglages par défaut. */
export async function loadMentalMathSettings(): Promise<MentalMathSettings> {
  try {
    const { data } = await supabaseAdmin.from("app_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
    return normalizeSettings(data?.value);
  } catch {
    return normalizeSettings(null);
  }
}
