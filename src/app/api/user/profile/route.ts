import { sanitizeAvatar } from "@/lib/avatarUrl";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { USER_SELECT_COLUMNS } from "@/lib/userColumns";
import { isCaliaVoice } from "@/lib/caliaVoices";
import { personNameError } from "@/lib/personName";

/**
 * Mise à jour des champs de profil que l'utilisateur peut modifier LUI-MÊME
 * sur son propre compte. Avant, ces `update` partaient directement du
 * navigateur (`supabase.from("users").update(...)`) en s'appuyant sur la RLS.
 *
 * Allowlist STRICTE : tout champ hors de cette liste est ignoré silencieusement
 * — impossible de toucher `role`, `parent_id`, `status`, `two_factor_enabled`,
 * `grade_level`, etc. depuis ici.
 */
/** Colonnes du profil que l'utilisateur peut lire sur SON PROPRE compte :
 * la liste "safe" partagée (USER_SELECT_COLUMNS, sans les colonnes forensic)
 * + deux flags 2FA/onboarding. Remplace tous les
 * `supabase.from("users").select(...).eq("auth_id", …)` côté client. */
const READABLE = `${USER_SELECT_COLUMNS}, two_factor_locked_by_parent, needs_grade_choice, extra_levels, specialties_chosen_at, tour_completed`;

export async function GET(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    const { data, error } = await supabaseAdmin
      .from("users")
      .select(READABLE)
      .eq("id", me.id)
      .maybeSingle();
    if (error) return NextResponse.json({ error: sanitizeErrorMessage(error.message) }, { status: 500 });
    return NextResponse.json(data);
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err) || "Erreur interne") }, { status: 500 });
  }
}

const STRING_FIELDS = new Set(["first_name", "last_name"]);
const BOOL_FIELDS = new Set([
  "notif_weekly_reports",
  "notif_offers_news",
  "onboarding_completed",
  // Tutoriel guidé de première visite terminé (ou quitté) ; repassé à false par « Revoir le tutoriel ».
  "tour_completed",
]);

export async function PATCH(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const patch: Record<string, unknown> = {};

    for (const [k, v] of Object.entries(body)) {
      if (STRING_FIELDS.has(k) && typeof v === "string") {
        const problem = personNameError(v);
        if (problem) return NextResponse.json({ error: problem }, { status: 400 });
        patch[k] = v.trim();
      } else if (BOOL_FIELDS.has(k) && typeof v === "boolean") patch[k] = v;
      // Champ énuméré : seule une voix de la liste blanche est acceptée.
      else if (k === "calia_voice" && isCaliaVoice(v)) patch[k] = v;
      // Mode clair / sombre choisi dans le profil (voir src/lib/theme.ts).
      else if (k === "theme_preference" && (v === "light" || v === "dark")) patch[k] = v;
      // Le thème de saison n'est plus une préférence de compte : c'est un réglage du site (voir src/lib/season.ts).
      // Avatar : uniquement une image servie par le site (voir sanitizeAvatar).
      else if (k === "avatar") {
        const avatar = sanitizeAvatar(v);
        if (avatar === null) return NextResponse.json({ error: "Avatar invalide" }, { status: 400 });
        patch[k] = avatar;
      }
    }

    // L'acceptation des CGU n'est horodatée que par le serveur, au moment où
    // l'onboarding est marqué terminé (jamais une date fournie par le client).
    if (patch.onboarding_completed === true) {
      patch.cgu_accepted_at = new Date().toISOString();
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: "Aucun champ modifiable fourni" }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from("users").update(patch).eq("id", me.id);
    if (error) return NextResponse.json({ error: sanitizeErrorMessage(error.message) }, { status: 500 });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    console.error("[user/profile] error:", err);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err) || "Erreur interne") }, { status: 500 });
  }
}
