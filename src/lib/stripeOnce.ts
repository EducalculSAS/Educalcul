import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";

/** Effet d'un webhook qu'un rejeu ne doit pas répéter : marqué avant, démarqué s'il échoue. */
export async function once(key: string, effect: () => Promise<unknown>) {
  const { error } = await supabaseAdmin.from("stripe_processed_events").insert({ event_id: key });
  if (error?.code === "23505") return;
  if (error) throw new Error(error.message);
  try {
    await effect();
  } catch (e) {
    await supabaseAdmin.from("stripe_processed_events").delete().eq("event_id", key);
    throw e;
  }
}
