import { NextRequest, NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthIdentityOnly } from "@/lib/apiAuth";
import { realEmail } from "@/lib/childEmail";
import { sendEmail } from "@/lib/mailer";
import { rateLimitWithBackoff } from "@/lib/rateLimitAdvanced";
import {
  passwordChangedEmail,
  emailChangedEmail,
  signInMethodLinkedEmail,
  signInMethodRemovedEmail,
} from "@/lib/emailTemplates";

type EventType = "password_changed" | "email_changed" | "method_linked" | "method_removed";

export async function POST(req: NextRequest) {
  try {
    // Identité seule : après une réinitialisation ou à l'inscription Google, la 2FA ou le profil ne sont pas encore là.
    // Cette route n'écrit qu'à l'adresse du compte lui-même.
    const me = await getAuthIdentityOnly(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    // Chaque appel envoie un vrai e-mail : sans plafond, une boucle depuis un
    // compte connecté suffisait à épuiser le quota d'envoi quotidien du site
    // (et plus aucun e-mail — codes 2FA, réinitialisations — ne partait).
    const rl = await rateLimitWithBackoff(`security-email:${me.authId}`, 6, 60 * 60 * 1000);
    if (!rl.allowed) return NextResponse.json({ success: false }, { status: 429 });

    const body = await req.json().catch(() => ({}));
    const event = body?.event as EventType;
    // Texte repris dans un e-mail officiel : court, sans balisage, et une
    // vraie adresse pour « nouvel e-mail ».
    const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[<>\s]+/g, " ").trim().slice(0, max) : "");
    const rawEmail = clean(body?.newEmail, 254);
    const newEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : "";
    const method = clean(body?.method, 40);

    const { data: profile } = await supabaseAdmin
      .from("users")
      .select("first_name, email")
      .eq("auth_id", me.authId)
      .maybeSingle();

    const firstName = profile?.first_name || "Utilisateur";
    const toEmail = realEmail(profile?.email) || realEmail(me.email) || "";
    if (!toEmail) return NextResponse.json({ success: false });

    let tmpl: { subject: string; textPart: string; htmlPart: string };

    switch (event) {
      case "password_changed":
        tmpl = passwordChangedEmail(firstName);
        break;
      case "email_changed":
        tmpl = emailChangedEmail(firstName, newEmail || toEmail);
        break;
      case "method_linked":
        tmpl = signInMethodLinkedEmail(firstName, method || "Méthode inconnue");
        break;
      case "method_removed":
        tmpl = signInMethodRemovedEmail(firstName, method || "Méthode inconnue");
        break;
      default:
        return NextResponse.json({ error: "Événement inconnu" }, { status: 400 });
    }

    await sendEmail({ toEmail, toName: firstName, ...tmpl });
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}

