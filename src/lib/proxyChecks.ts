import { isBanned } from "@/lib/accountBan";
import type { NextRequest } from "next/server";
import { ipMatchesCidr } from "@/lib/adminIpAllowlist";
import { getClientIp } from "@/lib/ipGeo";
import { IMPERSONATION_COOKIE_NAME } from "@/lib/impersonationCookie";

/** Lectures de compte utilisées par le proxy (src/proxy.ts) : rôle, 2FA, liste d'IP. */

// ✓ SECURITY: Note - SERVICE_KEY is only used here for role checking
// Consider creating a restricted role in Supabase with only SELECT on users.role
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE!;

// SubtleCrypto plutôt que le module Node "crypto" (identique en résultat à
// src/lib/twoFactor.ts#hashTwoFactorValue qui utilise createHash côté Node).
async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function getAuthUserId(token: string): Promise<string | null> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const user = await res.json();
    return user?.id || null;
  } catch {
    return null;
  }
}

export async function getRole(authId: string): Promise<{ role: string; id: number; adminLevel: string | null; requires2FA: boolean } | null> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/users?auth_id=eq.${encodeURIComponent(authId)}&select=id,role,status,ban_reason,ban_until,admin_level,two_factor_enabled,has_passkey`,
      { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const row = rows?.[0];
    if (!row) return null;
    // Même garde qu'apiAuth.ts : un JWT valide ne suffit pas si le compte a
    // été banni depuis son émission.
    if (isBanned(row)) return null;
    if (!row.role) return null;
    // Même règle que getAuthenticatedUser.
    const requires2FA = row.role === "admin" || !!row.two_factor_enabled || !!row.has_passkey;
    return { role: row.role, id: row.id, adminLevel: row.admin_level ?? null, requires2FA };
  } catch {
    return null;
  }
}

/** Compte à qui appartient la session 2FA valide de ce navigateur (à comparer au compte connecté), ou null. */
export async function twoFactorUserId(req: NextRequest): Promise<number | null> {
  // Cookie httpOnly (voir src/lib/twoFactorCookie.ts) — nom en dur ici plutôt
  // qu'importé pour ne pas tirer next/headers dans ce fichier Edge Middleware.
  const token = req.cookies.get("edu_2fa")?.value;
  if (!token) return null;
  try {
    const tokenHash = await sha256Hex(token);
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/two_factor_sessions?token_hash=eq.${tokenHash}&select=user_id,expires_at`,
      { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const row = rows?.[0];
    return row && new Date(row.expires_at) > new Date() ? row.user_id : null;
  } catch {
    return null;
  }
}

/** Compte visé par l'usurpation admin en cours dans ce navigateur, ou null. */
export async function impersonatedUserId(req: NextRequest): Promise<number | null> {
  const id = req.cookies.get(IMPERSONATION_COOKIE_NAME)?.value;
  if (!id) return null;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/impersonation_sessions?id=eq.${encodeURIComponent(id)}&select=target_id`,
      { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
    );
    if (!res.ok) return null;
    return (await res.json())?.[0]?.target_id ?? null;
  } catch {
    return null;
  }
}

// Liste blanche IP admin — désactivée tant que la table est vide (pas de
// risque de se bloquer soi-même). Requête REST directe comme le reste de ce
// fichier (runtime Edge, pas le client supabaseAdmin habituel).
export async function isIpAllowed(req: NextRequest): Promise<boolean> {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/admin_ip_allowlist?select=cidr`,
      { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
    );
    if (!res.ok) return true; // panne de lecture → ne bloque pas tous les admins
    const rows: { cidr: string }[] = await res.json();
    if (!rows || rows.length === 0) return true; // liste vide = désactivée

    const ip = getClientIp(req);
    if (!ip) return false;
    return rows.some((row) => ipMatchesCidr(ip, row.cidr));
  } catch {
    return true;
  }
}
