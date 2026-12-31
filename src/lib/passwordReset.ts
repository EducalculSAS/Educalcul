import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sendEmail } from "@/lib/mailer";
import { buildEmailHtml, EMAIL_BASE_URL } from "@/lib/emailTemplates";
import { escapeHtml } from "@/lib/htmlEscape";
import { realEmail } from "@/lib/childEmail";
import { validateUsername } from "@/lib/validation";

type Target = {
  authId: string;
  to: string;
  name: string;
  /** Présent quand le lien part chez le parent pour le compte de son enfant (élève sans e-mail). */
  child?: { firstName: string; username: string };
};

/** Saisie = adresse e-mail : le compte qu'elle désigne, et c'est à elle qu'on écrit. */
async function targetByEmail(email: string): Promise<Target | null> {
  const { data: authId, error } = await supabaseAdmin.rpc("find_auth_id_by_email", { p_email: email });
  if (error) console.error("[password-reset] RPC :", error.message);
  if (!authId) return null;
  const { data: profile } = await supabaseAdmin.from("users").select("first_name").eq("auth_id", authId).maybeSingle();
  return { authId, to: email, name: profile?.first_name || "" };
}

/** Saisie = pseudo d'élève : à son adresse s'il en a une, sinon à celle de son parent. */
async function targetByUsername(entered: string): Promise<Target | null> {
  const username = validateUsername(entered);
  if (!username) return null;
  const { data: child } = await supabaseAdmin
    .from("users").select("auth_id, first_name, email, parent_id").eq("child_username", username).eq("role", "child").maybeSingle();
  if (!child?.auth_id) return null;
  const own = realEmail(child.email);
  if (own) return { authId: child.auth_id, to: own, name: child.first_name || "" };
  if (!child.parent_id) return null;
  const { data: parent } = await supabaseAdmin.from("users").select("first_name, email").eq("id", child.parent_id).maybeSingle();
  const to = realEmail(parent?.email);
  if (!to) return null;
  return { authId: child.auth_id, to, name: parent?.first_name || "", child: { firstName: child.first_name || "", username } };
}

function resetMail(target: Target, link: string) {
  const name = target.name || "Utilisateur";
  const intro = target.child
    ? `Un nouveau mot de passe a été demandé pour le compte de votre enfant ${target.child.firstName} (pseudo : ${target.child.username}). Ce lien change le mot de passe de son compte, pas le vôtre.`
    : "Vous avez demandé la réinitialisation de votre mot de passe Educalcul.";
  const subject = target.child ? `Mot de passe du compte de ${target.child.firstName}` : "Réinitialisation de votre mot de passe";
  const label = target.child ? "Changer son mot de passe" : "Réinitialiser mon mot de passe";
  return {
    subject,
    textPart: `Bonjour ${name},\n\n${intro}\n\n${label} :\n${link}\n\nLien valable 1h.\n\nL'équipe Educalcul`,
    htmlPart: buildEmailHtml({
      title: subject,
      preheader: subject,
      body: `
        <p style="margin:0 0 16px;">Bonjour <strong>${escapeHtml(name)}</strong>,</p>
        <p style="margin:0 0 16px;">${escapeHtml(intro)}</p>
        <p style="margin:0 0 24px;font-size:13px;color:#6b7280;">Ce lien est valable <strong>1 heure</strong> et ne peut être utilisé qu'une seule fois.</p>
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin:0 0 20px;">
          <tr>
            <td style="background:#fffbeb;border-left:3px solid #c5a148;padding:14px 18px;border-radius:0 8px 8px 0;">
              <p style="margin:0;font-size:13px;color:#92400e;">Si cette demande ne vient pas de vous, ignorez cet e-mail : rien ne change.</p>
            </td>
          </tr>
        </table>
      `,
      cta: { label, url: link },
    }),
  };
}

/** Envoie le lien de changement de mot de passe. `false` : l'e-mail n'est pas parti (compte introuvable = `true`). */
export async function sendPasswordReset(entered: string): Promise<boolean> {
  const target = entered.includes("@") ? await targetByEmail(entered) : await targetByUsername(entered);
  if (!target) return true;

  // Le lien vise toujours le compte d'authentification du titulaire (adresse technique pour un élève sans e-mail).
  const { data: authUser, error: userError } = await supabaseAdmin.auth.admin.getUserById(target.authId);
  if (userError || !authUser.user?.email) {
    console.error("[password-reset] getUserById :", userError?.message);
    return true;
  }
  const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email: authUser.user.email });
  if (linkError || !linkData?.properties?.hashed_token) {
    console.error("[password-reset] generateLink :", linkError?.message);
    return true;
  }
  target.name ||= authUser.user.user_metadata?.first_name || "";

  // Notre propre lien : celui de Supabase ouvre une session « implicite » que le client (PKCE) refuse.
  const link = `${EMAIL_BASE_URL}/auth/update-password?token_hash=${encodeURIComponent(linkData.properties.hashed_token)}${target.child ? "&compte=enfant" : ""}`;
  const result = await sendEmail({ toEmail: target.to, toName: target.name || "Utilisateur", ...resetMail(target, link) });
  if (!result.success) console.error("[password-reset] sendEmail :", result.error);
  return !!result.success;
}
