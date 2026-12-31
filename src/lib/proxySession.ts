import { NextRequest, NextResponse } from "next/server";
import type { updateSession } from "@/lib/supabase/middleware";
import { getRole, impersonatedUserId, isIpAllowed, twoFactorUserId } from "@/lib/proxyChecks";
import { expireIfIdle } from "@/lib/sessionExpiry";
import { getDashboardPath } from "@/lib/authRedirect";

type Session = Awaited<ReturnType<typeof updateSession>>;

/** La redirection doit emporter les cookies de session éventuellement rafraîchis, sinon la page suivante verrait un jeton périmé. */
export function redirectWithSession(req: NextRequest, session: Session, path: string): NextResponse {
  const res = NextResponse.redirect(new URL(path, req.url));
  session.response().cookies.getAll().forEach((c) => res.cookies.set(c));
  return res;
}

const PRIVATE = /^\/(admin|parent|child|dashboard)(\/|$)/;

/** Session expirée par inactivité : cookies effacés, et retour à la connexion depuis l'accueil et les espaces privés. */
export async function idleSignOut(req: NextRequest, session: Session): Promise<NextResponse | null> {
  const { pathname } = req.nextUrl;
  // Les autres pages /auth (retour Google, nouveau mot de passe) et /logout gèrent leur session elles-mêmes.
  if (!session.authId || pathname === "/logout" || (pathname.startsWith("/auth/") && pathname !== "/auth/connexion")) return null;
  if (!(await expireIfIdle(session.authId, session.sessionId, req.cookies.get("edu_2fa")?.value))) return null;

  const names = req.cookies.getAll().map((c) => c.name).filter((n) => n.startsWith("sb-") || n === "edu_2fa");
  const toLogin = pathname === "/" || pathname === "/auth/connexion" || PRIVATE.test(pathname);
  names.forEach((n) => req.cookies.delete(n));
  const res = toLogin ? NextResponse.redirect(new URL("/auth/connexion?reason=timeout", req.url)) : NextResponse.next({ request: req });
  names.forEach((n) => res.cookies.delete(n));
  return res;
}

/**
 * Tableau de bord vers lequel renvoyer l'accueil et la connexion, ou null. Il faut une session complète : la 2FA
 * validée quand le compte l'exige (et l'IP admise pour un admin). La page d'arrivée garde ses propres gardes.
 */
export async function dashboardFor(req: NextRequest, authId: string | null): Promise<string | null> {
  if (!authId) return null;
  const [user, twoFactorId] = await Promise.all([getRole(authId), twoFactorUserId(req)]);
  if (!user || (user.requires2FA && twoFactorId !== user.id)) return null;
  if (user.role === "admin" && !(await isIpAllowed(req))) return null;
  return getDashboardPath(user.role);
}

/**
 * La 2FA de ce compte reste-t-elle à faire avant d'ouvrir /parent ou /child ? Un admin en usurpation n'a pas le code
 * de la personne : il passe. Le tunnel d'inscription n'est pas concerné (compte absent ou sans 2FA).
 */
export async function needsSecondFactor(req: NextRequest, authId: string): Promise<boolean> {
  const user = await getRole(authId);
  if (!user?.requires2FA || (await twoFactorUserId(req)) === user.id) return false;
  return (await impersonatedUserId(req)) !== user.id;
}
