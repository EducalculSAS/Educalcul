import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getLiveSubscription } from "@/lib/subscriptionLive";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { isTrialEligible } from "@/lib/trialEligibility";

/**
 * État d'abonnement de l'utilisateur connecté (plan, features, conso IA du
 * jour). Remplace les 5 `supabase.from(...)` du hook client useSubscription
 * (users, subscriptions, subscription_plans, user_ai_interactions) — ces
 * tables ne sont plus lisibles depuis le navigateur.
 */
const FREE_FEATURES = {
  ai_access: "none",
  ai_daily_limit: 0,
  max_children: 1,
  detailed_reports: false,
  priority_support: false,
  offline_access: false,
  custom_avatars: false,
  access_level_exercises: "facile",
  calia_classe: false,
};

const ADMIN_FEATURES = {
  ai_access: "unlimited",
  ai_daily_limit: -1,
  max_children: 99,
  detailed_reports: true,
  priority_support: true,
  offline_access: true,
  custom_avatars: true,
  access_level_exercises: "difficile",
  calia_classe: true,
};

export async function GET(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    if (me.role === "admin") {
      return NextResponse.json({
        plan_id: null,
        plan_name: "Admin",
        status: "active",
        features: ADMIN_FEATURES,
        ai_uses_today: 0,
      });
    }

    // L'enfant hérite de l'abonnement du parent.
    let subUserAuthId = me.authId;
    if (me.role === "child" && me.parent_id) {
      const { data: parent } = await supabaseAdmin
        .from("users")
        .select("auth_id")
        .eq("id", me.parent_id)
        .maybeSingle();
      if (parent?.auth_id) subUserAuthId = parent.auth_id;
    }

    const sub = await getLiveSubscription(subUserAuthId);

    let plan_id: number | null = null;
    let plan_name = "Découverte";
    let features: Record<string, unknown> = FREE_FEATURES;

    if (sub?.plan_id) {
      const { data: plan } = await supabaseAdmin
        .from("subscription_plans")
        .select("id, name, features")
        .eq("id", Number(sub.plan_id))
        .maybeSingle();
      if (plan) {
        plan_id = plan.id;
        plan_name = plan.name;
        features = { ...FREE_FEATURES, ...(plan.features as object) };
      }
    }

    // Distingue "jamais souscrit -> plan gratuit légitime" de "a déjà eu un
    // abonnement payant, aujourd'hui résilié/expiré -> doit repasser par
    // /parent/subscription pour régulariser". Sans ça, ParentLayout ne peut
    // pas laisser passer les comptes gratuits (qui n'ont jamais de ligne
    // "subscriptions") sans rouvrir la porte aux comptes payants en défaut.
    let status: string = sub ? "active" : "none";
    if (!sub) {
      const { data: anySub } = await supabaseAdmin
        .from("subscriptions")
        .select("id")
        .eq("user_id", subUserAuthId)
        .limit(1)
        .maybeSingle();
      if (!anySub) status = "free";
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const { count } = await supabaseAdmin
      .from("user_ai_interactions")
      .select("*", { count: "exact", head: true })
      .eq("user_id", me.id)
      .eq("feature_type", "ai_tutor")
      .gte("created_at", todayStart.toISOString());

    // Pour l'écran Abonnement du parent : ne plus annoncer d'essai à un compte qui en a déjà profité.
    const trialEligible = me.role === "parent" ? await isTrialEligible(me.authId) : undefined;

    return NextResponse.json({
      trialEligible,
      plan_id,
      plan_name,
      status,
      features,
      ai_uses_today: count ?? 0,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err) || "Erreur interne") }, { status: 500 });
  }
}
