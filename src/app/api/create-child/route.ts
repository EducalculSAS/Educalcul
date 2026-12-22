import { forumTextIssue } from "@/lib/forumFilter";
import { sanitizeAvatar } from "@/lib/avatarUrl";
import { isPasswordPwned, PWNED_MESSAGE } from "@/lib/pwnedPassword";
import { NextResponse } from "next/server";
import { describeAuthError, PROFILE_FAILED_MESSAGE } from "@/lib/authErrors";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { requireRole } from "@/lib/apiAuth";
import { validatePassword, isValidEmail, validateUsername } from "@/lib/validation";
import { internalChildEmail, isInternalEmail, USERNAME_TAKEN_MESSAGE } from "@/lib/childEmail";
import { rateLimitWithBackoff, RATE_LIMITS } from "@/lib/rateLimitAdvanced";
import { SCHOOL_LEVELS } from "@/lib/constants";
import { hasActiveSubscription } from "@/lib/subscriptionGate";
import { getChildLimit, childLimitMessage } from "@/lib/childLimit";

const GRADE_LEVELS = new Set(SCHOOL_LEVELS.map((l) => l.value));

export async function POST(request: Request) {
  try {
    const requester = await requireRole(request, ["parent", "admin"]);
    if (!requester) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Un parent sans abonnement actif ne peut pas créer d'enfant — même s'il
    // a contourné le verrou côté client (parent/layout.tsx) en appelant cette
    // route directement. Les admins ne sont pas concernés.
    if (requester.role === "parent" && !(await hasActiveSubscription(requester.authId))) {
      return NextResponse.json({ error: "Un abonnement actif est requis pour ajouter un enfant." }, { status: 403 });
    }

    // Adresse e-mail du parent pas encore confirmée : pas de profil enfant.
    if (requester.role === "parent") {
      const { data: me } = await supabaseAdmin.from("users").select("email_verified_at").eq("id", requester.id).maybeSingle();
      if (!me?.email_verified_at) {
        return NextResponse.json({ error: "Confirmez d'abord votre adresse e-mail (lien reçu par e-mail)." }, { status: 403 });
      }
    }

    // Nombre d'enfants inclus dans la formule (les admins ne sont pas concernés).
    if (requester.role === "parent") {
      const limit = await getChildLimit(requester);
      if (!limit.canAdd) return NextResponse.json({ error: childLimitMessage(limit), code: "child_limit" }, { status: 403 });
    }

    const config = RATE_LIMITS["child-account:mutate"];
    const rl = await rateLimitWithBackoff(`create-child:${requester.id}`, config.maxAttempts, config.windowMs);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Trop de tentatives, réessayez dans quelques minutes." }, { status: 429 });
    }

    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const username = typeof body.username === "string" && body.username.trim() ? body.username.trim() : null;
    const gradeLevel = typeof body.gradeLevel === "string" ? body.gradeLevel : "";
    const avatar = sanitizeAvatar(body.avatar) || "avatar1.png";

    // Le pseudo sert à se connecter : il est obligatoire. L'e-mail de l'enfant, lui, est facultatif.
    if (!password || !firstName) {
      return NextResponse.json({ error: "Prénom et mot de passe sont requis." }, { status: 400 });
    }
    if (!username || !validateUsername(username, 30)) {
      return NextResponse.json({ error: "Choisissez un pseudo d'au moins 3 caractères (lettres, chiffres, tiret, underscore)." }, { status: 400 });
    }
    // Le prénom et le pseudo se lisent sur le forum : mêmes règles que les messages.
    if ([firstName, lastName, username].some((n) => forumTextIssue(n) !== null)) {
      return NextResponse.json({ error: "Ce prénom ou ce pseudo n'est pas accepté (grossièreté ou coordonnées). Choisissez-en un autre." }, { status: 400 });
    }
    if (email && (!isValidEmail(email) || isInternalEmail(email))) {
      return NextResponse.json({ error: "Adresse email invalide" }, { status: 400 });
    }
    const pwError = validatePassword(password);
    if (pwError) return NextResponse.json({ error: pwError }, { status: 400 });
    if (await isPasswordPwned(password)) return NextResponse.json({ error: PWNED_MESSAGE }, { status: 400 });
    if (!GRADE_LEVELS.has(gradeLevel)) {
      return NextResponse.json({ error: "Niveau scolaire invalide" }, { status: 400 });
    }

    // Unicité du nom d'utilisateur — vérifiée côté serveur (avant, le client
    // faisait la requête lui-même, contournable).
    if (username) {
      const { data: taken } = await supabaseAdmin
        .from("users")
        .select("id")
        .eq("child_username", username)
        .maybeSingle();
      if (taken) {
        return NextResponse.json({ error: "Ce nom d'utilisateur est déjà pris." }, { status: 409 });
      }
    }

    // 1. Compte Supabase Auth — role toujours forcé à "child".
    // Sans e-mail réel, le compte Auth porte une adresse technique dérivée du pseudo (voir childEmail.ts).
    const { data: created, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email || internalChildEmail(username),
      password,
      email_confirm: true,
      user_metadata: { role: "child", first_name: firstName, last_name: lastName },
    });
    if (authError || !created?.user) {
      console.error("[create-child] auth create failed:", authError);
      // Chaque erreur d'authentification a son message en français (adresse déjà inscrite, mot de passe trop faible, trop de
      // tentatives…) ; avant, toutes devenaient « Operation failed ». Sans e-mail saisi, une adresse « déjà inscrite » est
      // l'adresse technique dérivée du pseudo : c'est le pseudo qu'il faut changer.
      const failure = describeAuthError(authError, { context: "create", emailGiven: !!email });
      return NextResponse.json({ error: failure.message }, { status: failure.status });
    }

    // 2. Profil public.users — parent_id forcé au demandeur (jamais une valeur
    // fournie par le client). Avant, cet INSERT était fait depuis le navigateur.
    const { error: profileError } = await supabaseAdmin.from("users").insert({
      auth_id: created.user.id,
      parent_id: requester.id,
      first_name: firstName,
      last_name: lastName,
      email: email || null,
      child_username: username,
      grade_level: gradeLevel,
      avatar,
      role: "child",
      status: "active",
    });
    if (profileError) {
      // Rollback : pas de compte Auth orphelin si le profil échoue.
      await supabaseAdmin.auth.admin.deleteUser(created.user.id).catch(() => {});
      console.error("[create-child] profile insert failed:", profileError);
      // Pseudo pris entre-temps par un autre parent : message clair ; toute autre cause : message français générique.
      if (profileError.code === "23505") return NextResponse.json({ error: USERNAME_TAKEN_MESSAGE }, { status: 409 });
      return NextResponse.json({ error: PROFILE_FAILED_MESSAGE }, { status: 500 });
    }

    return NextResponse.json({ success: true, user: { id: created.user.id } }, { status: 200 });
  } catch (error: unknown) {
    console.error("[create-child] server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
