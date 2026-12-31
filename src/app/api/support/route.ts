import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { validateEmail, validateString, isValidUUID } from "@/lib/validation";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { getRules } from "@/lib/access/account";

// GET — tickets de l'utilisateur
export async function GET(req: Request) {
  try {
    // A user can only list their OWN tickets — identity from the JWT.
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Connexion expirée : rechargez la page." }, { status: 401 });
    const userId = me.authId;

    const { data: tickets, error } = await supabaseAdmin
      .from("support_tickets")
      .select(`
        id, subject, message, status, priority, created_at, updated_at,
        replies:ticket_replies(id, admin_name, author_name, reply_message, is_admin, replied_at)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[support-get] Database error:", error);
      return NextResponse.json({ error: "Impossible de charger les messages." }, { status: 500 });
    }
    return NextResponse.json(tickets || []);
  } catch (err: unknown) {
    console.error("[support-get] Error:", err);
    return NextResponse.json({ error: "Erreur du serveur, réessayez dans un instant." }, { status: 500 });
  }
}

// POST — créer un ticket
export async function POST(req: Request) {
  try {
    // Ticket is bound to the authenticated user; the client cannot forge user_id.
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Connexion expirée : rechargez la page." }, { status: 401 });
    const userId = me.authId;

    const { userEmail, userName, subject, message } = await req.json();

    // ✓ HIGH PRIORITY FIX: Add rate limiting
    const rateLimitKey = userId;
    const config = RATE_LIMITS["support:ticket"];
    const rl = await rateLimitWithBackoff(`support:${rateLimitKey}`, config.maxAttempts, config.windowMs);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Trop de messages envoyés. Réessayez un peu plus tard." },
        { status: 429 }
      );
    }

    // ✓ VALIDATION: Validate all inputs
    if (userId && !isValidUUID(userId)) {
      return NextResponse.json({ error: "Compte invalide." }, { status: 400 });
    }

    if (userEmail && !validateEmail(userEmail)) {
      return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
    }

    // Simple display field for the admin dashboard — identity is already
    // bound to the authenticated userId above, so only length-cap it (real
    // names can contain digits, e.g. "Ruben2").
    const validatedUserName = validateString(userName, 200) || "";

    const validatedSubject = validateString(subject, 500);
    if (!validatedSubject || validatedSubject.length < 5) {
      return NextResponse.json({ error: "Le sujet doit faire entre 5 et 500 caractères." }, { status: 400 });
    }

    const validatedMessage = validateString(message, 10000);
    if (!validatedMessage || validatedMessage.length < 20) {
      return NextResponse.json({ error: "Le message doit faire au moins 20 caractères." }, { status: 400 });
    }

    // La priorité vient de la formule (« Support prioritaire »), jamais du navigateur.
    // Formule illisible : la demande part quand même, en priorité normale.
    const priority = await getRules(userId)
      .then((rules) => (rules.priority_support ? "high" : "normal"))
      .catch(() => "normal");

    const { data, error } = await supabaseAdmin
      .from("support_tickets")
      .insert({
        user_id: userId || null,
        user_email: userEmail || "",
        user_name: validatedUserName,
        subject: validatedSubject,
        message: validatedMessage,
        priority,
        status: "Ouvert",
      })
      .select()
      .single();

    if (error) {
      console.error("[support-post] Database error:", error);
      return NextResponse.json({ error: "Impossible d'envoyer le message." }, { status: 500 });
    }
    return NextResponse.json(data, { status: 201 });
  } catch (err: unknown) {
    console.error("[support-post] Error:", err);
    return NextResponse.json({ error: "Erreur du serveur, réessayez dans un instant." }, { status: 500 });
  }
}
