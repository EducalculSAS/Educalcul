import type Stripe from "stripe";
import { NextResponse } from "next/server";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { stripe, subscriptionIsEntitled, subscriptionPeriodEnd, subscriptionPeriodStart } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getAuthenticatedUser } from "@/lib/apiAuth";
import { cancelPreviousSubscription } from "@/lib/replaceSubscription";

// POST — sync after Stripe checkout redirect with session_id
export async function POST(req: Request) {
  try {
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { sessionId } = await req.json();
    const authId = me.authId;
    if (!sessionId) return NextResponse.json({ error: "Missing params" }, { status: 400 });
    // "free" est le sentinel utilisé pour le plan gratuit (pas de session Stripe
    // réelle à synchroniser) — le compte a déjà été créé directement par
    // /api/auth/create-account, rien à faire ici.
    if (sessionId === "free") return NextResponse.json({ success: true, plan_id: "free" });

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });

    if (session.status !== "complete") {
      return NextResponse.json({ error: "Session not paid" }, { status: 400 });
    }

    const planId = session.metadata?.planId;
    if (!planId) return NextResponse.json({ error: "No planId in metadata" }, { status: 400 });

    // La session de paiement doit être celle de CE compte (identifiant posé côté serveur à sa création).
    if (session.metadata?.userId !== authId) {
      return NextResponse.json({ error: "Session non autorisée" }, { status: 403 });
    }

    // On écrit l'état RÉEL de l'abonnement Stripe, et seulement s'il donne accès. Avant, rappeler cette route avec
    // l'identifiant d'un ancien paiement remettait l'abonnement « actif » même après une résiliation.
    const sub = session.subscription && typeof session.subscription === "object" ? (session.subscription as Stripe.Subscription) : null;
    if (!sub || !subscriptionIsEntitled(sub)) {
      return NextResponse.json({ success: true, plan_id: planId, unchanged: true });
    }

    await cancelPreviousSubscription(authId, sub.id);
    await supabaseAdmin.from("subscriptions").upsert({
      user_id: authId,
      plan_id: planId,
      status: "active",
      stripe_customer_id: session.customer as string,
      stripe_subscription_id: sub.id,
      current_period_start: subscriptionPeriodStart(sub) ?? new Date().toISOString(),
      current_period_end: subscriptionPeriodEnd(sub),
      cancel_at_period_end: sub.cancel_at_period_end ?? false,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });

    return NextResponse.json({ success: true, plan_id: planId });
  } catch (err: unknown) {
    console.error("sync-subscription error:", err);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(err)) }, { status: 500 });
  }
}
