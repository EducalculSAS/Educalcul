import "server-only";
import { getAccount } from "@/lib/access/account";
import { rateLimitWithBackoff } from "@/lib/rateLimitAdvanced";
import { parisDay } from "@/lib/studentStats";
import { supabaseAdmin } from "@/lib/supabaseClient";

/** Quotas par jour (heure de Paris) des formules. */

const TWO_DAYS = 2 * 24 * 3600 * 1000;

/** Compte une utilisation ; faux si le quota du jour est épuisé. Atomique (fonction SQL des débits). */
export async function consumeDaily(kind: "calia" | "classe" | "correction" | "review" | "minigame", userId: number | string, limit: number): Promise<boolean> {
  if (limit < 0) return true;
  if (limit === 0) return false;
  // La clé porte le jour : le compteur repart à zéro à minuit, sans blocage qui déborde.
  const { allowed } = await rateLimitWithBackoff(`quota:${kind}:${userId}:${parisDay()}`, limit, TWO_DAYS, 1_000_000);
  return allowed;
}

export async function consumeCalia(authId: string): Promise<{ allowed: boolean; reason?: string }> {
  const { id, rules } = await getAccount(authId);
  const limit = rules.calia_messages_per_day;
  if (id === null) return { allowed: false, reason: "Utilisateur introuvable" };
  if (limit === 0) return { allowed: false, reason: "Calia n'est pas incluse dans ta formule." };
  if (await consumeDaily("calia", id, limit)) return { allowed: true };
  return { allowed: false, reason: `Tu as utilisé tes ${limit} messages d'aujourd'hui. Calia revient demain.` };
}

export const CORRECTION_QUOTA_MESSAGE = "Tu as utilisé toutes tes corrections détaillées d'aujourd'hui. Reviens demain.";

export async function consumeCorrection(authId: string): Promise<boolean> {
  const { id, rules } = await getAccount(authId);
  return consumeDaily("correction", id ?? authId, rules.ai_corrections_per_day);
}

/**
 * Mini-jeux : la limite porte sur les jeux différents du jour, relancer le même (page rechargée) ne coûte rien.
 * Sans `gameType`, ne consomme rien (affichage du reste).
 */
export async function checkMinigames(authId: string, gameType?: string): Promise<{ allowed: boolean; reason?: string; remaining: number }> {
  const { id, rules } = await getAccount(authId);
  if (id === null) return { allowed: false, reason: "Utilisateur introuvable", remaining: 0 };
  const limit = rules.minigames_per_day;
  if (limit < 0) return { allowed: true, remaining: -1 };

  const { data } = await supabaseAdmin.from("minigame_sessions").select("game_type, created_at").eq("user_id", id).gte("created_at", new Date(Date.now() - TWO_DAYS).toISOString());
  const today = parisDay();
  const played = new Set((data ?? []).filter((s) => parisDay(s.created_at) === today).map((s) => s.game_type));
  const remaining = Math.max(0, limit - played.size);
  if (gameType && played.has(gameType)) return { allowed: true, remaining };
  if (remaining > 0 && (!gameType || (await consumeDaily("minigame", id, limit)))) return { allowed: true, remaining };
  return { allowed: false, reason: `Ta formule permet ${limit} mini-jeu${limit > 1 ? "x" : ""} par jour. Reviens demain.`, remaining: 0 };
}

/** La formule comprend-elle Calia (discussion ou classe) ? Sans compter le quota du jour. */
export async function hasAIAccess(authId: string): Promise<boolean> {
  const { rules, id } = await getAccount(authId);
  return id !== null && (rules.calia_messages_per_day !== 0 || rules.calia_classe_turns_per_day !== 0);
}

export async function hasCaliaClasseAccess(authId: string): Promise<boolean> {
  const { rules, id } = await getAccount(authId);
  return id !== null && rules.calia_classe_turns_per_day !== 0;
}
