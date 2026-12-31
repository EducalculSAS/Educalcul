import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sendEmail } from "@/lib/mailer";
import { notify } from "@/lib/notify";
import { buildEmailHtml } from "@/lib/emailTemplates";
import { requireRole } from "@/lib/apiAuth";
import { supportLinkForAuthId } from "@/lib/supportLink";
import { accountEmail } from "@/lib/accountEmail";
import { escapeHtml } from "@/lib/htmlEscape";
import { SITE_URL } from "@/lib/seo/site";


export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Défense en profondeur : proxy.ts protège déjà /api/admin/*, mais on revérifie ici au cas où.
    const admin = await requireRole(request, ["admin"]);
    if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    const { message } = body;

    if (!message) {
      return NextResponse.json({ error: "Message requis" }, { status: 400 });
    }

    const adminName = "Support Educalcul"; // Could be dynamic if we fetch current user

    // 1. Insert Reply
    const { error: replyError } = await supabaseAdmin
      .from('ticket_replies')
      .insert({
        ticket_id: id,
        admin_name: adminName,
        reply_message: message,
        replied_at: new Date().toISOString()
      });

    if (replyError) return NextResponse.json({ error: sanitizeErrorMessage(replyError.message) }, { status: 500 });

    // 2. Le ticket passe en « Répondu », comme l'écran l'annonce.
    const { error: updateError } = await supabaseAdmin
      .from('support_tickets')
      .update({ status: 'Répondu', updated_at: new Date().toISOString() })
      .eq('id', id);

    if (updateError) return NextResponse.json({ error: sanitizeErrorMessage(updateError.message) }, { status: 500 });

    let warning: string | undefined;

    // 3. E-mail : pour un compte, son adresse enregistrée ; sinon celle laissée dans le formulaire de contact.
    // Jamais une adresse envoyée par le navigateur.
    const { data: ticket } = await supabaseAdmin
      .from("support_tickets").select("user_id, user_email, user_name, subject").eq("id", id).maybeSingle();
    const to = ticket?.user_id ? await accountEmail(ticket.user_id) : ticket?.user_email;
    const link = ticket?.user_id ? await supportLinkForAuthId(ticket.user_id) : "/contact";
    if (ticket && to) {
      // Charger le template depuis la DB
      const { data: tmpl } = await supabaseAdmin.from("email_templates").select("subject,body").eq("key", "support_reply").single();
      const firstName = ticket.user_name?.split(" ")[0] || "Utilisateur";
      const safeName = escapeHtml(firstName);
      const emailSubject = tmpl ? tmpl.subject.replace(/\{\{name\}\}/g, firstName) : `Re: ${ticket.subject} : Educalcul Support`;
      const bodyHtml = tmpl
        ? tmpl.body.replace(/\{\{name\}\}/g, safeName).replace(/\{\{reply\}\}/g, message.replace(/\n/g, "<br>"))
        : `<p>Bonjour ${safeName},</p><blockquote style="border-left:3px solid #c5a148;padding:12px 16px;background:#fffbeb;">${message.replace(/\n/g, "<br>")}</blockquote>`;
      const emailHtml = buildEmailHtml({ title: emailSubject, body: bodyHtml, cta: { label: ticket.user_id ? "Voir le message" : "Nous contacter", url: `${SITE_URL}${link}` } });
      const emailText = `Bonjour ${firstName},\n\nNotre équipe a répondu à votre message :\n\n${message}\n\nL'équipe Educalcul`;

      const result = await sendEmail({
        toEmail: to,
        toName: ticket.user_name || "Visiteur",
        subject: emailSubject,
        textPart: emailText,
        htmlPart: emailHtml,
        fromEmail: "support@educalcul.com",
        fromName: "Support Educalcul",
      });

      if (!result.success) {
        console.error("Email non envoyé:", result.error);
        warning = "Réponse enregistrée, mais l'e-mail n'est pas parti : prévenez la personne autrement.";
      }
    }

    // La cloche sonne pour tout compte, avec ou sans adresse.
    if (ticket?.user_id) {
      await notify({ userId: ticket.user_id, type: "support_reply", title: "Réponse à votre message", body: message.slice(0, 80), link });
    }

    return NextResponse.json({ success: true, warning });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
