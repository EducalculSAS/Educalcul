import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sendEmail } from "@/lib/mailer";

/** À qui écrire à propos d'un abonnement Stripe (webhook). */
export const frDate = (d: string | number | null | undefined) =>
  d ? new Date(typeof d === "number" ? d * 1000 : d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }) : null;

/** Le parent derrière un abonnement (par client ou par abonnement Stripe), avec sa formule. */
export async function getSubscriber(column: "stripe_customer_id" | "stripe_subscription_id", value: string) {
  const { data } = await supabaseAdmin
    .from("subscriptions")
    .select("user_id, plan_id, current_period_end")
    .eq(column, value)
    .maybeSingle();
  if (!data?.user_id) return null;
  const [{ data: profile }, { data: plan }] = await Promise.all([
    supabaseAdmin.from("users").select("first_name, email").eq("auth_id", data.user_id).maybeSingle(),
    supabaseAdmin.from("subscription_plans").select("name").eq("id", data.plan_id ?? -1).maybeSingle(),
  ]);
  if (!profile?.email) return null;
  return {
    firstName: (profile.first_name as string) || "",
    email: profile.email as string,
    authId: data.user_id as string,
    planName: (plan?.name as string) || "Educalcul",
  };
}

// Toujours attendu (await) par les appelants : sur Vercel, un envoi lancé sans être
// attendu peut être coupé dès que la réponse au webhook est partie.
export const mail = (to: { email: string; firstName: string }, tmpl: { subject: string; textPart: string; htmlPart: string }) =>
  sendEmail({ toEmail: to.email, toName: to.firstName || "Utilisateur", ...tmpl }).catch(console.error);
