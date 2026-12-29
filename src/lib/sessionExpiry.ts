import { supabaseAdmin } from "@/lib/supabaseClient";
import { hashTwoFactorValue } from "@/lib/twoFactor";
import { isIdle, SERVER_IDLE_MS } from "@/lib/sessionDurations";

/**
 * Session restée sans signal de présence (ordinateur éteint ou en veille, onglet fermé) : elle est morte. Jugé au
 * serveur, à la première requête du retour : session Supabase révoquée et session 2FA effacée. Le signal
 * (`user_devices.last_active_at`) n'est écrit que par une requête qui a elle-même passé ce contrôle. Session sans
 * ligne (connexion toute fraîche) ou lecture en échec : on ne conclut rien.
 */
export async function expireIfIdle(authId: string, sessionId: string | null, twoFactorToken?: string | null): Promise<boolean> {
  if (!sessionId) return false;
  const { data } = await supabaseAdmin
    .from("user_devices")
    .select("last_active_at")
    .eq("auth_id", authId)
    .eq("session_id", sessionId)
    .order("last_active_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data || !isIdle(Date.parse(data.last_active_at), SERVER_IDLE_MS)) return false;
  await Promise.all([
    supabaseAdmin.rpc("revoke_auth_session", { p_auth_id: authId, p_session_id: sessionId }),
    twoFactorToken ? supabaseAdmin.from("two_factor_sessions").delete().eq("token_hash", hashTwoFactorValue(twoFactorToken)) : null,
  ]);
  return true;
}
