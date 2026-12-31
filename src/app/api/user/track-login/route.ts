import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser, getAuthIdentityOnly } from "@/lib/apiAuth";
import { getIpGeo, positionColumns } from "@/lib/ipGeo";
import {
  DEVICE_ID_COOKIE_NAME,
  DEVICE_ID_COOKIE_MAX_AGE,
  getDeviceIdFromRequest,
  summarizeDeviceLabel,
  decodeSessionIdFromAuthHeader,
} from "@/lib/deviceIdentity";

export const dynamic = "force-dynamic";

// Contrôle d'authentification STANDARD (compte banni, 2FA obligatoire), au lieu
// d'un appel brut à auth.getUser qui les contournait (relevé à l'audit du
// 2026-09-16). Ces routes ne sont appelées que par les mises en page parent/élève,
// donc après la 2FA : aucun risque de casser le suivi d'une connexion en cours.
async function getUser(request: Request) {
  const me = await getAuthenticatedUser(request);
  return me ? { id: me.authId } : null;
}

export async function POST(request: Request) {
  try {
    const authUser = await getUser(request);
    if (!authUser)
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const { device_type, user_agent } = await request.json().catch(() => ({}));
    // Fetch DB user
    const { data: dbUser } = await supabaseAdmin
      .from("users")
      .select(
        "id, role, email, login_count, login_streak, last_login_date",
      )
      .eq("auth_id", authUser.id)
      .maybeSingle();

    if (!dbUser)
      return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Adresse changée puis confirmée : la fiche suit celle d'Auth. Le jeton peut être périmé (changement fait par un
    // admin), d'où la relecture d'Auth avant d'écrire. Les enfants ont une adresse de contact distincte.
    const tokenEmail = (await getAuthIdentityOnly(request))?.email;
    if (dbUser.role === "parent" && tokenEmail && tokenEmail !== dbUser.email) {
      const { data } = await supabaseAdmin.auth.admin.getUserById(authUser.id);
      if (data.user?.email) await supabaseAdmin.from("users").update({ email: data.user.email }).eq("id", dbUser.id);
    }

    const today = new Date().toISOString().split("T")[0];
    const yesterday = new Date(Date.now() - 86400000)
      .toISOString()
      .split("T")[0];
    const isNewDay = dbUser.last_login_date !== today;

    // Lue dans les en-têtes de l'hébergeur, sans appel externe : refaite à chaque signal pour suivre l'utilisateur.
    const geo = getIpGeo(request);

    const updates: Record<string, unknown> = {
      last_active_at: new Date().toISOString(),
      ...positionColumns(geo),
    };
    if (geo.ip) updates.last_login_ip = geo.ip;
    if (device_type) updates.device_type = device_type;
    if (user_agent) updates.user_agent = user_agent;

    if (isNewDay) {
      updates.last_login_date = today;
      updates.login_count = (dbUser.login_count || 0) + 1;
      updates.login_streak =
        dbUser.last_login_date === yesterday
          ? (dbUser.login_streak || 0) + 1
          : 1;
    }

    // Update users table + insert login history row (independent writes, run in parallel)
    if (isNewDay) {
      await Promise.all([
        supabaseAdmin.from("users").update(updates).eq("auth_id", authUser.id),
        supabaseAdmin.from("user_login_history").insert({
          user_id: dbUser.id,
          logged_at: new Date().toISOString(),
          ip: geo.ip || null,
          city: geo.city || null,
          country: geo.country || null,
          latitude: geo.latitude ?? null,
          longitude: geo.longitude ?? null,
          device_type: device_type || null,
          user_agent: user_agent || null,
        }),
      ]);
    } else {
      await supabaseAdmin
        .from("users")
        .update(updates)
        .eq("auth_id", authUser.id);
    }

    // "Appareils connectés" (voir UserSessionsList.tsx) : une ligne par
    // appareil PHYSIQUE, identifié par un cookie stable — pas une ligne par
    // connexion Supabase (auth.sessions en crée une nouvelle à chaque
    // signInWithPassword, y compris pour le même Mac qui se reconnecte,
    // d'où les doublons "Mac"/"Ordinateur" observés). Cet appel est déjà
    // fait à chaque montage + toutes les 2 min (throttle 25s côté client),
    // donc last_active_at reste à jour sans action supplémentaire, et le
    // session_id stocké reste quasi toujours frais pour la révocation.
    let deviceId = getDeviceIdFromRequest(request);
    const isNewDeviceCookie = !deviceId;
    const sessionId = decodeSessionIdFromAuthHeader(request);
    // Sans cookie, l'id de session : deux signaux simultanés d'un même navigateur donnent ainsi une seule ligne.
    if (!deviceId) deviceId = sessionId ?? crypto.randomUUID();

    await supabaseAdmin.from("user_devices").upsert(
      {
        auth_id: authUser.id,
        device_id: deviceId,
        label: summarizeDeviceLabel(user_agent),
        user_agent: user_agent || null,
        session_id: sessionId,
        last_active_at: new Date().toISOString(),
      },
      { onConflict: "auth_id,device_id" },
    );

    const response = NextResponse.json({ ok: true, is_new_day: isNewDay });
    if (isNewDeviceCookie) {
      response.cookies.set(DEVICE_ID_COOKIE_NAME, deviceId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: DEVICE_ID_COOKIE_MAX_AGE,
      });
    }
    return response;
  } catch (err: unknown) {
    return NextResponse.json(
      { error: sanitizeErrorMessage(errMessage(err)) },
      { status: 500 },
    );
  }
}
