import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { selectAllPages } from "@/lib/selectAllPages";
import { sendEmail } from "@/lib/mailer";
import { renewalReminderEmail } from "@/lib/emailTemplates";
import { monthsOfPeriod, shortPeriodLabel } from "@/lib/billingPeriods";

const DAY = 86_400_000;

/**
 * Reconduction tacite (Code de la consommation, art. L.215-1) : prévenir entre 3 mois et 1 mois avant l'échéance, une
 * fois par échéance, pour les formules d'au moins un trimestre. Renvoie le nombre d'e-mails partis.
 */
export async function sendRenewalReminders(now = Date.now()): Promise<number> {
  const subs = await selectAllPages((from, to) =>
    supabaseAdmin
      .from("subscriptions")
      .select("id, user_id, plan_id, stripe_subscription_id, current_period_end, renewal_reminder_for")
      .in("status", ["active", "trialing"])
      .eq("cancel_at_period_end", false)
      .gte("current_period_end", new Date(now + 30 * DAY).toISOString())
      .lte("current_period_end", new Date(now + 60 * DAY).toISOString())
      .order("id")
      .range(from, to),
  );
  let count = 0;
  for (const s of subs) {
    const end = new Date(s.current_period_end).getTime();
    // Sans abonnement Stripe (accès offert), rien n'est reconduit.
    if (!s.stripe_subscription_id || (s.renewal_reminder_for && new Date(s.renewal_reminder_for).getTime() === end)) continue;
    const { data: plan } = await supabaseAdmin.from("subscription_plans").select("name, billing_interval").eq("id", s.plan_id).maybeSingle();
    if (!plan || (monthsOfPeriod(plan.billing_interval) ?? 0) < 3) continue;
    const { data: parent } = await supabaseAdmin.from("users").select("first_name, email").eq("auth_id", s.user_id).maybeSingle();
    if (!parent?.email) continue;
    const date = new Date(end).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
    const tmpl = renewalReminderEmail(parent.first_name || "", plan.name, date, shortPeriodLabel(plan.billing_interval));
    const sent = await sendEmail({ toEmail: parent.email, toName: parent.first_name || "", ...tmpl });
    if (sent?.success !== false) {
      await supabaseAdmin.from("subscriptions").update({ renewal_reminder_for: s.current_period_end }).eq("id", s.id);
      count++;
    }
  }
  return count;
}
