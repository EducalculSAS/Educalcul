import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { realEmail } from "@/lib/childEmail";

/** L'adresse enregistrée sur un compte (jamais celle qu'envoie un navigateur) ; null s'il n'en a pas. */
export async function accountEmail(authId: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from("users").select("email").eq("auth_id", authId).maybeSingle();
  return realEmail(data?.email);
}
