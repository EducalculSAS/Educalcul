import { getClientIp } from "@/lib/apiAuth";
import { NextRequest, NextResponse } from "next/server";
import { runAfterResponse } from "@/lib/background";
import { randomBytes } from "crypto";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { validateEmail } from "@/lib/validation";
import { signupNameError } from "@/lib/personName";
import { isProviderVerified, startEmailVerification } from "@/lib/emailVerification";
import { sanitizeErrorMessage, errMessage, isEmailTakenError } from "@/lib/safeError";
import { getAuthIdentityOnly } from "@/lib/apiAuth";
import { CONSENT_REQUIRED } from "@/lib/legalConsent";

export async function POST(req: NextRequest) {
  try {
    const {
      role,
      firstName,
      lastName,
      email: typedEmail,
      password,
      sessionId,
      existingAuthId,
      cguAcceptedAt,
    } = (await req.json().catch(() => null)) ?? {};

    // ✓ HIGH PRIORITY FIX: Input validation
    if (!role || !firstName || !typedEmail || !sessionId) {
      return NextResponse.json({ error: "Informations manquantes : reprenez l'inscription depuis le début." }, { status: 400 });
    }

    if (!cguAcceptedAt) {
      return NextResponse.json({ error: CONSENT_REQUIRED }, { status: 400 });
    }

    // ✓ SECURITY: this endpoint used to trust ANY sessionId at face value —
    // meaning a crafted request could create a full account without ever
    // paying. For real Stripe checkouts, account creation now happens
    // exclusively in the webhook (checkout.session.completed), which Stripe's
    // signature guarantees is genuine. This route only remains for the free
    // plan, which has no payment to fake in the first place.
    if (sessionId !== "free") {
      return NextResponse.json(
        { error: "Ce flux d'inscription n'est plus utilisé pour les abonnements payants." },
        { status: 400 }
      );
    }

    const validatedFirstName = String(firstName).trim();
    const validatedLastName = String(lastName || "").trim();
    const nameProblem = signupNameError(validatedFirstName) ?? signupNameError(validatedLastName, { optional: true });
    if (nameProblem) return NextResponse.json({ error: nameProblem }, { status: 400 });

    // ✓ HIGH PRIORITY FIX: Validate email format
    let email: string = typedEmail;
    if (!validateEmail(email)) {
      return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
    }

    // ✓ SECURITY (élévation de privilèges + comptes orphelins) : l'inscription
    // publique ne crée que des comptes "parent". Un compte "child" doit
    // toujours être créé par un parent authentifié via /api/create-child
    // (qui exige un parent_id et un email interne @educalcul.user) — accepter
    // "child" ici permettrait de créer des comptes enfants sans parent,
    // rattachés à un vrai email, en contournant le modèle du produit.
    // Les comptes admin sont provisionnés hors de ce flux.
    if (role !== "parent") {
      return NextResponse.json({ error: "Type de compte invalide." }, { status: 400 });
    }

    // ✓ HIGH PRIORITY FIX: Advanced rate limiting with backoff
    const ip = getClientIp(req);
    const config = RATE_LIMITS["auth:signup"];
    const rl = await rateLimitWithBackoff(`auth:signup:${ip}`, config.maxAttempts, config.windowMs);
    if (!rl.allowed) {
      const message = rl.blocked
        ? "Trop de tentatives d'inscription. Réessayez dans une heure."
        : "Trop de tentatives d'inscription. Réessayez dans quelques minutes.";
      return NextResponse.json({ error: message }, { status: 429 });
    }

    // ✓ SECURITY (IDOR) : existingAuthId vient du client — sans vérification,
    // n'importe qui pouvait fournir l'auth_id d'un AUTRE utilisateur et faire
    // écraser son profil (prénom/nom/rôle) par cette route non authentifiée.
    // On n'accepte existingAuthId que s'il correspond à la session réellement
    // authentifiée de l'appelant (token Bearer vérifié côté serveur).
    // getAuthIdentityOnly (pas getAuthenticatedUser) : ce cas précis est
    // justement celui d'un utilisateur Google déjà authentifié mais SANS
    // encore de ligne public.users — getAuthenticatedUser exige cette ligne
    // et renverrait toujours null ici, 401-isant systématiquement toute
    // inscription Google + plan gratuit.
    let authUserId: string = "";
    if (existingAuthId) {
      const me = await getAuthIdentityOnly(req);
      if (!me || me.authId !== existingAuthId) {
        return NextResponse.json({ error: "Session invalide." }, { status: 401 });
      }
      authUserId = existingAuthId;
      // L'adresse d'un compte déjà connecté est celle de son jeton, jamais celle envoyée.
      if (me.email) email = me.email;
    }

    // Si pas d'auth existant -> créer l'utilisateur Supabase Auth (flow email/password)
    if (!authUserId) {
      // Mot de passe temporaire cryptographiquement sûr (l'utilisateur définira
      // le sien via le magic link). Math.random() n'est pas adapté aux secrets.
      const actualPassword =
        password || randomBytes(24).toString("base64url");

      const { data: authData, error: authError } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password: actualPassword,
          email_confirm: true,
          user_metadata: {
            first_name: validatedFirstName,
            last_name: validatedLastName || "",
            role,
          },
        });

      if (authError || !authData.user) {
        console.error("Auth creation error:", authError);
        const error = isEmailTakenError(authError)
          ? "Un compte existe déjà avec cette adresse. Connectez-vous ou utilisez « Mot de passe oublié »."
          : "Le compte n'a pas pu être créé. Réessayez dans quelques minutes.";
        return NextResponse.json({ error }, { status: 400 });
      }

      authUserId = authData.user.id;
    }

    // Créer la ligne dans public.users
    const { data: existingRow } = await supabaseAdmin
      .from("users")
      .select("id, role, status")
      .eq("auth_id", authUserId)
      .maybeSingle();

    // Cette route ne modifie jamais un compte existant (un élève ne devient pas parent, un compte inactif ne se
    // réactive pas). Seul le rappel d'une inscription déjà faite (retour d'inscription gratuite) réussit, sans écrire.
    if (existingRow) {
      if (existingRow.role === "parent" && existingRow.status === "active") {
        return NextResponse.json({ success: true, userId: authUserId, requireEmailConfirm: false });
      }
      return NextResponse.json({ error: "Un compte existe déjà pour cette adresse." }, { status: 409 });
    }

    // isNewAccount : seul l'appel qui a réellement inséré la ligne envoie l'e-mail de bienvenue (double-clic, retry réseau).
    let isNewAccount = true;
    const { error: insertError } = await supabaseAdmin.from("users").insert({
      auth_id: authUserId,
      first_name: validatedFirstName,
      last_name: validatedLastName || "",
      email,
      role,
      status: "active",
      cgu_accepted_at: new Date().toISOString(), // date du serveur, jamais celle du navigateur
    });
    if (insertError) {
      console.error("User record insert error:", insertError);
      if (!insertError.message.includes("duplicate") && !insertError.message.includes("unique")) {
        return NextResponse.json({ error: "Le profil n'a pas pu être enregistré. Réessayez dans quelques minutes." }, { status: 500 });
      }
      isNewAccount = false;
    }

    // Email de bienvenue : uniquement à la création réelle du compte, pas à
    // chaque appel de cette route (voir isNewAccount ci-dessus).
    // Vérification de l'adresse (voir emailVerification.ts) : un compte Google est vérifié d'office, sinon l'e-mail
    // de bienvenue contient le lien de confirmation, et l'espace parent reste fermé tant qu'il n'a pas été cliqué.
    let requireEmailConfirm = false;
    if (isNewAccount && email && email.includes("@")) {
      requireEmailConfirm = !(await isProviderVerified(authUserId));
      runAfterResponse(
        startEmailVerification({ authId: authUserId, email, firstName: validatedFirstName, paid: false })
          .catch((e) => console.error("[create-account] vérification d'e-mail :", e)),
      );
    }

    return NextResponse.json({ success: true, userId: authUserId, requireEmailConfirm });
  } catch (error: unknown) {
    console.error("Account creation error:", error);
    return NextResponse.json(
      { error: sanitizeErrorMessage(errMessage(error) || "Erreur interne") },
      { status: 500 }
    );
  }
}
