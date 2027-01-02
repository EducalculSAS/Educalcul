import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { normalizeSettings, SETTINGS_KEY, type PuzzleSettings } from "./index";

export async function loadPuzzleSettings(): Promise<PuzzleSettings> {
  const { data } = await supabaseAdmin.from("app_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  return normalizeSettings(data?.value);
}
