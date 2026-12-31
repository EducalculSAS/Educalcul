import "server-only";
import { createHash, randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sendEmail } from "@/lib/mailer";
import { welcomeEmail, EMAIL_BASE_URL } from "@/lib/emailTemplates";
import { rateLimitWithBackoff } from "@/lib/rateLimitAdvanced";

/**
 * Vérification de l'adresse e-mail des comptes parents. Un compte créé par e-mail et mot de passe reste NON confirmé
 * chez Supabase (aucune connexion possible) tant que l'adresse n'est pas prouvée : clic sur le lien reçu, « mot de
 * passe oublié » ou connexion Google. Sans cela, n'importe qui pouvait poser un mot de passe sur l'adresse d'un autre.
 * Les comptes plus anciens sont « confirmés » sans preuve : pour eux, seul `users.email_verified_at` ferme l'espace
 * parent (src/app/parent/layout.tsx). Le lien porte un jeton à usage unique ; seule son empreinte est gardée en base.
 */
const TTL_MS = 24 * 60 * 60 * 1000;

/** À passer à `createUser` pour un compte dont l'adresse reste à prouver. */
export const UNPROVEN_ACCOUNT = { email_confirm: false, app_metadata: { confirm_on_link: true } };

export const hashVerifyToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Le compte Auth a-t-il été créé par un fournisseur qui garantit l'adresse (Google) ? */
export async function isProviderVerified(authId: string): Promise<boolean> {
  const { data } = await supabaseAdmin.auth.admin.getUserById(authId);
  const u = data?.user;
  if (!u) return false;
  const providers = [u.app_metadata?.provider, ...(Array.isArray(u.app_metadata?.providers) ? u.app_metadata.providers : [])];
  return providers.includes("google");
}

export async function markEmailVerified(userId: number): Promise<void> {
  await supabaseAdmin
    .from("users")
    .update({ email_verified_at: new Date().toISOString(), email_verify_token_hash: null, email_verify_expires_at: null })
    .eq("id", userId);
}

/** Lien de confirmation cliqué : le compte devient utilisable avec son mot de passe. */
export async function confirmEmail(userId: number, authId: string): Promise<boolean> {
  const { error } = await supabaseAdmin.auth.admin.updateUserById(authId, { email_confirm: true });
  if (error) {
    console.error("[emailVerification] confirmation impossible :", error.message);
    return false;
  }
  await markEmailVerified(userId);
  return true;
}

/** L'adresse a pu être prouvée ailleurs que par notre lien (« mot de passe oublié », Google) : on le reporte. */
export async function settleProvenEmail(userId: number, authId: string): Promise<boolean> {
  const { data } = await supabaseAdmin.auth.admin.getUserById(authId);
  const u = data?.user;
  const confirmedSinceSignup = !!u?.app_metadata?.confirm_on_link && !!u.email_confirmed_at;
  if (!confirmedSinceSignup && !(await isProviderVerified(authId))) return false;
  await markEmailVerified(userId);
  return true;
}

/** Connexion refusée faute de confirmation (le mot de passe est bon) : un nouveau lien part, 3 par heure au plus. */
export async function resendVerificationByEmail(email: string): Promise<boolean> {
  const { data: authId } = await supabaseAdmin.rpc("find_auth_id_by_email", { p_email: email });
  if (!authId) return false;
  const { data: row } = await supabaseAdmin.from("users").select("id, first_name").eq("auth_id", authId).maybeSingle();
  if (!row) return false;
  const rl = await rateLimitWithBackoff(`resend-verification:${row.id}`, 3, 60 * 60 * 1000);
  if (!rl.allowed) return false;
  return sendVerificationEmail({ userId: row.id, email, firstName: row.first_name || "" });
}

/** Crée un nouveau lien (l'ancien ne marche plus) et envoie l'e-mail de bienvenue qui le contient. */
export async function sendVerificationEmail(opts: { userId: number; email: string; firstName: string; paid?: boolean }): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  const { error } = await supabaseAdmin
    .from("users")
    .update({ email_verify_token_hash: hashVerifyToken(token), email_verify_expires_at: new Date(Date.now() + TTL_MS).toISOString() })
    .eq("id", opts.userId);
  if (error) {
    console.error("[emailVerification] jeton non enregistré :", error.message);
    return false;
  }
  const url = `${EMAIL_BASE_URL}/api/auth/verify-email?t=${encodeURIComponent(token)}`;
  const tmpl = welcomeEmail(opts.firstName, url, opts.paid);
  const res = await sendEmail({ toEmail: opts.email, toName: opts.firstName || "Parent", ...tmpl });
  return !!res.success;
}

/** Après la création du profil d'un parent : vérifié d'office (Google) ou e-mail de vérification envoyé. */
export async function startEmailVerification(opts: { authId: string; email: string; firstName: string; paid?: boolean }): Promise<void> {
  const { data: row } = await supabaseAdmin.from("users").select("id, email_verified_at").eq("auth_id", opts.authId).maybeSingle();
  if (!row || row.email_verified_at) return;
  if (await isProviderVerified(opts.authId)) {
    await markEmailVerified(row.id);
    return;
  }
  if (opts.email) await sendVerificationEmail({ userId: row.id, email: opts.email, firstName: opts.firstName, paid: opts.paid });
}

/**
 * Garde des routes d'action d'un parent : tant que l'adresse n'est pas confirmée, on répond 403. L'écran de l'espace
 * parent est déjà fermé (layout) ; ceci couvre un appel direct à l'API. Renvoie null quand tout va bien.
 */
export async function unverifiedParentResponse(me: { id: number; role: string }): Promise<Response | null> {
  if (me.role !== "parent") return null;
  const { data } = await supabaseAdmin.from("users").select("email_verified_at").eq("id", me.id).maybeSingle();
  if (data?.email_verified_at) return null;
  return Response.json({ error: "Confirmez d'abord votre adresse e-mail (lien reçu par e-mail)." }, { status: 403 });
}
