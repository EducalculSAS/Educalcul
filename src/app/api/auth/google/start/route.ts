import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/siteUrl";
import { GOOGLE_STATE_COOKIE, GOOGLE_STATE_MAX_AGE_S, newGoogleState } from "@/lib/googleOAuthState";

/**
 * Démarre la connexion Google : tire un `state` aléatoire, le dépose dans un cookie httpOnly et redirige vers Google.
 * Le retour (`/api/auth/google/callback`) refuse toute réponse dont le `state` ne correspond pas au cookie : sans cela, un
 * tiers pourrait faire ouvrir à une victime un lien de retour contenant SON code Google et la connecter à son compte.
 */
export async function GET() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(`${getSiteUrl()}/auth/connexion?error=oauth&message=${encodeURIComponent("Connexion Google indisponible.")}`);

  const state = newGoogleState();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${getSiteUrl()}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });
  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  res.cookies.set(GOOGLE_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // le retour de Google est une navigation de haut niveau : Lax suffit à renvoyer le cookie
    path: "/api/auth/google",
    maxAge: GOOGLE_STATE_MAX_AGE_S,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
