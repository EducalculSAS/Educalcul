import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getLiveSubscription } from "@/lib/subscriptionLive";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { getAccount } from "@/lib/access/account";

/** État d'abonnement de l'utilisateur connecté (formule, droits, conso IA du jour) pour useSubscription. */
export async function GET(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const account = await getAccount(me.authId);
    if (account.role === "admin") {
      return NextResponse.json({ plan_id: null, plan_name: account.planName, status: "active", rules: account.rules, ai_uses_today: 0 });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const [sub, { data: anySub }, { count }] = await Promise.all([
      getLiveSubscription(account.payerAuthId),
      supabaseAdmin.from("subscriptions").select("id").eq("user_id", account.payerAuthId).limit(1).maybeSingle(),
      supabaseAdmin
        .from("user_ai_interactions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", me.id)
        .eq("feature_type", "ai_tutor")
        .gte("created_at", todayStart.toISOString()),
    ]);

    // Distingue « jamais souscrit » (gratuit légitime) de « abonnement résilié ou expiré » (à régulariser côté parent).
    const status = sub ? "active" : anySub ? "none" : "free";

    return NextResponse.json({
      plan_id: sub ? account.planId : null,
      plan_name: account.planName,
      status,
      rules: account.rules,
      ai_uses_today: count ?? 0,
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err) || "Erreur interne") }, { status: 500 });
  }
}
