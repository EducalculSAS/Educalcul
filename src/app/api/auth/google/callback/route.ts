import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { isFeatureEnabled } from "@/lib/featureFlags";
import { GOOGLE_STATE_COOKIE, googleStateMatches } from "@/lib/googleOAuthState";

/** Redirection vers la page de connexion avec un message ; le cookie `state` est toujours effacé (usage unique). */
function backToLogin(origin: string, message: string) {
  const res = NextResponse.redirect(`${origin}/auth/connexion?error=oauth&message=${encodeURIComponent(message)}`);
  res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const errorParam = searchParams.get("error");

  const redirectUri = `${origin}/api/auth/google/callback`;

  if (errorParam || !code) return backToLogin(origin, errorParam || "Connexion Google annulée.");

  // Protection CSRF : le `state` renvoyé par Google doit être celui posé dans le cookie par /api/auth/google/start.
  if (!googleStateMatches(req.cookies.get(GOOGLE_STATE_COOKIE)?.value, searchParams.get("state"))) {
    return backToLogin(origin, "Connexion Google expirée ou invalide. Recommence depuis la page de connexion.");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.id_token) {
      throw new Error(tokenData.error_description || tokenData.error || "Échange de token Google échoué.");
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: "google",
      token: tokenData.id_token,
    });

    if (error || !data.session) {
      throw new Error(error?.message || "Connexion Supabase via Google échouée.");
    }

    // Inscriptions coupées : un compte Google qui n'a pas encore de compte Educalcul ne passe pas
    // (les comptes existants se connectent normalement). Le compte d'authentification tout neuf,
    // créé à l'instant par Google, est retiré pour ne pas laisser de reste.
    if (!(await isFeatureEnabled("signups"))) {
      const { data: existing } = await supabaseAdmin.from("users").select("id").eq("auth_id", data.user.id).maybeSingle();
      if (!existing) {
        const ageMs = Date.now() - new Date(data.user.created_at).getTime();
        if (ageMs < 120_000) await supabaseAdmin.auth.admin.deleteUser(data.user.id).catch(() => {});
        return backToLogin(origin, "Les inscriptions sont momentanément fermées. Reviens bientôt.");
      }
    }

    const { access_token, refresh_token } = data.session;
    const res = NextResponse.redirect(`${origin}/auth/callback#access_token=${access_token}&refresh_token=${refresh_token}`);
    res.cookies.delete({ name: GOOGLE_STATE_COOKIE, path: "/api/auth/google" });
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (err: unknown) {
    console.error("[auth/google/callback] error:", err);
    return backToLogin(origin, sanitizeErrorMessage(errMessage(err) || String(err)));
  }
}
