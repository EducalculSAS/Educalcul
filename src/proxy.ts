import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { updateSession } from "@/lib/supabase/middleware";
import { getAuthUserId, getRole, isIpAllowed, twoFactorUserId } from "@/lib/proxyChecks";
import { decodeSessionIdFromAuthHeader } from "@/lib/deviceIdentity";
import { expireIfIdle } from "@/lib/sessionExpiry";
import { dashboardFor, idleSignOut, needsSecondFactor, redirectWithSession } from "@/lib/proxySession";
import { getDashboardPath } from "@/lib/authRedirect";
import { verifySupabaseJwt } from "@/lib/supabaseJwt";
import { getDisabledFeatures } from "@/lib/featureFlags";
import { isStrictCspPath, makeNonce, standardCsp, strictCsp } from "@/lib/csp";
import { FEATURE_BY_KEY, MAINTENANCE_KEY, blockingFeature, exemptFromMaintenance } from "@/lib/featureCatalog";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Plus aucune route /api/admin/* n'est lisible par un simple utilisateur
// connecté. Les lectures de /api/admin/{courses,exercises,quizzes} l'étaient :
// un élève pouvait y lire TOUT le contenu non publié (brouillons), et ces
// lectures passaient AVANT les contrôles de liste d'IP et de 2FA admin. Aucun
// écran non-admin ne les appelle plus — les pages élève chargent leur
// contenu côté serveur.

// Endpoints reachable without any session (route validates its own output)
function isPublic(pathname: string, method: string) {
  // Plans list shown on public signup - route strips subscriber data for non-admin
  if (pathname === "/api/admin/subscriptions" && method === "GET") return true;
  // Pendant une impersonation, la session active du navigateur est celle de
  // la CIBLE (parent/enfant), pas de l'admin — ces deux routes s'autorisent
  // elles-mêmes via le cookie httpOnly edu_impersonation, pas via ce garde
  // admin+2FA (voir src/lib/impersonationCookie.ts).
  if (pathname === "/api/admin/impersonate/status" && method === "GET") return true;
  if (pathname === "/api/admin/impersonate/end" && method === "POST") return true;
  // Messages envoyés PAR un admin à un parent/élève (avertissement, bannissement, message) : le destinataire n'est
  // pas admin. La route authentifie elle-même (getAuthenticatedUser) et ne renvoie que SES notifications ; le garde
  // admin les refusait en 403 sur chaque page, donc aucun message d'admin n'arrivait jamais à son destinataire.
  if (pathname === "/api/admin/notifications" && (method === "GET" || method === "PATCH")) return true;
  return false;
}

// Un admin « support » (accès restreint) ne voit que ces pages et ces API.
// Le menu les masquait déjà, mais une URL tapée à la main passait : la
// restriction est donc appliquée ici, au même endroit que le reste de la garde.
const SUPPORT_PAGES = ["/admin/dashboard", "/admin/support", "/admin/forum", "/admin/profile"];
const SUPPORT_APIS = ["/api/admin/stats", "/api/admin/support", "/api/admin/profile", "/api/admin/notifications"];
const within = (pathname: string, prefixes: string[]) => prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/** L'appelant est-il un admin ? (jeton en en-tête pour les API, cookie de
 * session pour les pages). Appelé seulement quand une fonctionnalité est
 * coupée : les admins passent toujours, pour pouvoir tester. */
async function requestIsAdmin(req: NextRequest): Promise<boolean> {
  let authId: string | null = null;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (token) authId = await getAuthUserId(token);
  if (!authId) {
    const supabase = createServerClient(SUPABASE_URL, ANON_KEY, {
      cookies: { getAll: () => req.cookies.getAll(), setAll: () => {} },
    });
    const { data } = await supabase.auth.getUser();
    authId = data.user?.id ?? null;
  }
  if (!authId) return false;
  return (await getRole(authId))?.role === "admin";
}

/**
 * Fonctionnalités coupées depuis l'admin (voir src/lib/featureCatalog.ts) :
 * page « indisponible » (ou page de maintenance) à la place de la page
 * demandée, 503 pour une API. L'URL ne change pas : dès la réactivation, un
 * simple rechargement rend la vraie page.
 */
async function featureGate(req: NextRequest, pathname: string, method: string): Promise<NextResponse | null> {
  const disabled = await getDisabledFeatures();
  if (disabled.size === 0) return null;

  const maintenance = disabled.has(MAINTENANCE_KEY) && !exemptFromMaintenance(pathname);
  const feature = maintenance ? FEATURE_BY_KEY.get(MAINTENANCE_KEY)! : blockingFeature(pathname, method, new Set(disabled.keys()));
  if (!feature) return null;
  if (await requestIsAdmin(req)) return null;

  const message = disabled.get(feature.key) ?? disabled.get(feature.parent ?? "") ?? null;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      {
        error: message || (maintenance ? "Educalcul est en maintenance. Revenez dans quelques instants." : `« ${feature.label} » est momentanément indisponible.`),
        unavailable: feature.key,
      },
      { status: 503, headers: { "Retry-After": "300" } },
    );
  }
  const target = new URL(maintenance ? "/maintenance" : "/indisponible", req.url);
  target.search = "";
  if (!maintenance) target.searchParams.set("f", feature.key);
  return NextResponse.rewrite(target, { request: { headers: req.headers } });
}

/**
 * Corps JSON illisible sur une API : réponse 400 claire, au lieu d'un 500 levé par chaque route au moment de
 * `await request.json()` (une centaine de routes, aucune ne le traitait comme une erreur du client). Le corps
 * est lu sur une copie : la route le reçoit intact. En cas de doute (corps trop gros, lecture impossible),
 * la requête passe, c'est la route qui tranche.
 */
async function rejectMalformedJson(req: NextRequest, pathname: string, method: string): Promise<NextResponse | null> {
  if (!pathname.startsWith("/api/") || pathname.startsWith("/api/webhooks/")) return null;
  if (method !== "POST" && method !== "PUT" && method !== "PATCH") return null;
  if (!(req.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) return null;
  const length = Number(req.headers.get("content-length") ?? "0");
  if (length > 1_000_000) return null;
  try {
    const text = await req.clone().text();
    if (text.trim()) JSON.parse(text);
    return null;
  } catch (err) {
    if (err instanceof SyntaxError) return NextResponse.json({ error: "Corps de requête invalide (JSON attendu)." }, { status: 400 });
    return null;
  }
}

async function handle(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;
  const method = req.method.toUpperCase();

  const malformed = await rejectMalformedJson(req, pathname, method);
  if (malformed) return malformed;

  const gated = await featureGate(req, pathname, method);
  if (gated) return gated;

  if (pathname.startsWith("/api/admin")) {
    // Garde spécifique aux API admin (JWT en header + rôle + 2FA) : totalement
    // indépendante du cookie de session, elle authentifie via le header
    // Authorization. Pas d'appel à updateSession() ici : ce serait un
    // aller-retour Supabase Auth payé en plus, pour rien.
    if (isPublic(pathname, method)) return NextResponse.next();

    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Signature vérifiée en local, puis toutes les vérifications partent ensemble (un seul aller-retour d'attente) :
    // session confirmée par le serveur Auth, compte, 2FA et liste d'IP. Toutes doivent passer.
    const claims = await verifySupabaseJwt(req);
    if (!claims) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const [authId, user, twoFactorId, ipOk, expired] = await Promise.all([
      getAuthUserId(token), getRole(claims.authId), twoFactorUserId(req), isIpAllowed(req),
      expireIfIdle(claims.authId, decodeSessionIdFromAuthHeader(req), req.cookies.get("edu_2fa")?.value),
    ]);
    if (authId !== claims.authId || expired) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // getRole() renvoie null aussi bien pour "profil introuvable" que pour
    // "compte banni" : dans les deux cas l'accès doit être refusé, y compris
    // aux endpoints normalement ouverts à tout utilisateur authentifié.
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    if (!ipOk) {
      return NextResponse.json({ error: "IP non autorisée" }, { status: 403 });
    }

    // 2FA obligatoire pour tout compte admin, dès sa création : un admin sans
    // TOTP passe par le code e-mail, puis configure son TOTP (routes
    // /api/auth/2fa/totp/*, hors de /api/admin/*).
    if (twoFactorId !== user.id) {
      return NextResponse.json({ error: "2FA required" }, { status: 401 });
    }
    if (user.adminLevel === "support" && !within(pathname, SUPPORT_APIS)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    // Toutes les autres routes API s'authentifient par le header Authorization
    // (voir src/lib/apiAuth.ts), jamais par le cookie de session : inutile d'y
    // rafraîchir ce cookie. Vu en prod : ce rafraîchissement (un round-trip
    // Supabase Auth) tournait sur CHAQUE appel /api/* d'un enfant connecté
    // (suivi de progression, vérif badges, etc.), ajoutant une latence
    // perceptible à toutes les pages authentifiées malgré leur conversion en
    // composants serveur.
    return NextResponse.next();
  }

  // Pages : rafraîchit le cookie de session pour que createSupabaseServerClient()
  // voie une identité à jour dans les Server Components. Le chemin est aussi
  // exposé en header (illisible autrement dans un layout serveur) — utilisé
  // par src/app/admin/layout.tsx pour renvoyer vers /auth/2fa-verify avec le
  // bon `redirect=` plutôt qu'un /admin/dashboard fixe qui faisait perdre la
  // page demandée après une re-vérification 2FA.
  req.headers.set("x-pathname", pathname);

  // /parent/subscription est l'unique page de l'espace parent ouverte aux visiteurs, et seulement pour le tunnel
  // d'inscription (?new=true, paiement avant création du compte). Sans ce paramètre ni cookie de session, le layout la
  // laissait passer pour que le tunnel marche, puis la page redirigeait côté navigateur : réponse 200 au lieu d'un 307.
  // Même règle qu'src/app/parent/layout.tsx, appliquée ici avant tout rendu.
  if (pathname === "/parent/subscription" && req.nextUrl.searchParams.get("new") !== "true" && !req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    return NextResponse.redirect(new URL("/auth/connexion", req.url));
  }

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const session = await updateSession(req, { strict: isAdminPage });
  const signedOut = await idleSignOut(req, session);
  if (signedOut) return signedOut;
  if (isAdminPage) return guardAdminPage(req, session);

  if (/^\/(parent|child)(\/|$)/.test(pathname) && session.authId && (await needsSecondFactor(req, session.authId))) {
    return redirectWithSession(req, session, `/auth/2fa-verify?redirect=${encodeURIComponent(pathname + req.nextUrl.search)}`);
  }

  // Accueil et connexion avec une session valide : droit au tableau de bord (nouvel onglet, navigateur relancé).
  const home = method === "GET" && (pathname === "/" || pathname === "/auth/connexion") ? await dashboardFor(req, session.authId) : null;
  return home ? redirectWithSession(req, session, home) : session.response();
}

/**
 * Point d'entrée : pose la Content-Security-Policy (src/lib/csp.ts) puis délègue au reste du garde. Pour une page « stricte », la CSP avec
 * nonce est aussi transmise à la requête : c'est en la lisant que Next met le nonce sur ses propres scripts.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isPage = !pathname.startsWith("/api/");
  let csp: string | null = null;
  if (isPage) {
    if (isStrictCspPath(pathname)) {
      csp = strictCsp(makeNonce());
      req.headers.set("content-security-policy", csp);
    } else {
      csp = standardCsp(pathname);
    }
  }
  const response = await handle(req);
  if (csp) response.headers.set("Content-Security-Policy", csp);
  return response;
}

/**
 * Garde des PAGES admin, ici et pas seulement dans src/app/admin/layout.tsx.
 *
 * Next.js ne ré-exécute pas un layout lors d'une navigation entre pages qui le
 * partagent : une requête RSC qui prétend venir de /admin/dashboard (en-tête
 * Next-Router-State-Tree) fait rendre /admin/users SANS le layout. Vérifié :
 * sans aucune connexion, cette requête renvoyait les données que les pages
 * admin chargent côté serveur avec la clé de service. Le proxy, lui, voit
 * passer toutes les requêtes.
 *
 * Même exigence que /api/admin/* : rôle admin, compte non banni, session 2FA
 * valide (y compris pour un admin qui n'a pas encore configuré son TOTP : il
 * passe d'abord par le code e-mail), liste d'IP.
 */
async function guardAdminPage(req: NextRequest, session: Awaited<ReturnType<typeof updateSession>>): Promise<NextResponse> {
  const redirectTo = (path: string) => redirectWithSession(req, session, path);

  if (!session.authId) return redirectTo("/auth/connexion");
  // Toutes les vérifications partent ensemble ; toutes doivent passer.
  const [confirmed, user, twoFactorId, ipOk] = await Promise.all([
    session.confirmed, getRole(session.authId), twoFactorUserId(req), isIpAllowed(req),
  ]);
  if (!confirmed || !user) return redirectTo("/auth/connexion");
  if (user.role !== "admin") return redirectTo(getDashboardPath(user.role));

  if (!ipOk) return new NextResponse("Accès admin refusé depuis cette adresse IP.", { status: 403 });
  if (twoFactorId !== user.id) {
    return redirectTo(`/auth/2fa-verify?redirect=${encodeURIComponent(req.nextUrl.pathname)}`);
  }
  const path = req.nextUrl.pathname;
  if (user.adminLevel === "support" && path !== "/admin" && !within(path, SUPPORT_PAGES)) {
    return redirectTo("/admin/dashboard");
  }
  return session.response();
}

export const config = {
  // Toutes les routes sauf les assets statiques : le matcher doit rester
  // large pour couvrir /api/admin/* (garde ci-dessus) et les pages
  // (rafraîchissement de session) — le tri entre les deux se fait dans la
  // fonction, pas dans le matcher.
  //
  // Chaque requête qui passe ici lance une fonction Vercel (temps de calcul facturé, 4 h/mois sur l'offre gratuite) :
  // on écarte tout ce qui n'a rien à contrôler : fichiers statiques de toute sorte et le script de démarrage du thème
  // (/api/boot-script), demandé à CHAQUE affichage de page.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/boot-script$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml|json|mjs|js|css|map|woff|woff2|mp3|mp4|webm|pdf)$).*)",
    // Gardés même quand l'adresse finit comme un fichier (/api/admin/…/x.json) : le filtre ci-dessus les laisserait passer.
    "/api/admin/:path*",
    "/(admin|parent|child)/:path*",
  ],
};

export default proxy;
