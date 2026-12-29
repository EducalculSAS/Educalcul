import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rafraîchit le cookie de session Supabase à chaque navigation (appelé
 * depuis src/proxy.ts, le middleware de l'app). Sans ça, un access token
 * expiré ne serait jamais renouvelé côté cookie et un Server Component
 * verrait un utilisateur "déconnecté" alors que sa session est valide.
 */
export async function updateSession(
  request: NextRequest,
  /** Pages sensibles (admin) : l'identité est aussi confirmée auprès du serveur Auth (révocation de session détectée). */
  options: { strict?: boolean } = {},
): Promise<{
  /** À lire en dernier : la réponse est recréée quand la session change. */
  response: () => NextResponse;
  authId: string | null;
  sessionId: string | null;
  /** Toujours vrai hors `strict`. À attendre avant d'ouvrir la page : lancé sans bloquer, pour que l'appelant lise le compte en même temps. */
  confirmed: Promise<boolean>;
}> {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          // En-têtes demandés par @supabase/ssr quand la session change (Cache-Control: private, no-store...) : une réponse qui porte
          // un cookie de session ne doit jamais être gardée par un cache partagé (CDN) puis servie à quelqu'un d'autre.
          Object.entries(headers ?? {}).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
        },
      },
    },
  );

  // getClaims() : vérifie la signature du jeton en local (clés ES256 du projet, JWKS en cache), sans aller-retour réseau
  // à chaque page, et rafraîchit le jeton s'il est expiré (le cookie est alors réécrit via setAll).
  // Limite connue : un jeton non expiré reste accepté après une révocation de session, jusqu'à son expiration ;
  // le statut banni/inactif est, lui, relu en base (getRole / getServerUser). Les pages admin demandent la
  // vérification stricte auprès du serveur Auth (options.strict).
  const { data } = await supabase.auth.getClaims();
  const authId = data?.claims?.sub ?? null;
  const confirmed = options.strict && authId
    ? supabase.auth.getUser().then((r) => r.data.user?.id === authId, () => false)
    : Promise.resolve(!options.strict || !!authId);
  return { response: () => supabaseResponse, authId, sessionId: (data?.claims?.session_id as string | undefined) ?? null, confirmed };
}
