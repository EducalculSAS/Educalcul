import { isPayingSubscriber } from "@/lib/subscriptionRule";
import { reconcileAllCosmetics } from "@/lib/cosmeticEntitlements";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { selectAllPages } from "@/lib/selectAllPages";
import { sendRenewalReminders } from "@/lib/renewalReminders";
import { sendEmail } from "@/lib/mailer";
import { inactivityWarningEmail } from "@/lib/emailTemplates";
import { deleteParentAccount } from "@/lib/deleteParentAccount";
import { cronSecretGuard } from "@/lib/cronAuth";

export const maxDuration = 300;

const DAY = 24 * 60 * 60 * 1000;
const frDate = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/**
 * Engagements de la Politique de confidentialité et des CGV, appliqués chaque
 * jour (Vercel Cron, voir vercel.json) :
 * 0. cosmétiques : retire le contour et la couleur de nom qu'un compte ne mérite plus (abonnement terminé) ;
 * 1. purge : historique de connexion > 12 mois, journaux d'erreurs > 6 mois ;
 * 2. rappel avant la reconduction d'un abonnement ANNUEL (entre 1 et 2 mois
 *    avant l'échéance, une seule fois par échéance) ;
 * 3. comptes parents inactifs (parent et enfants) depuis 3 ans : e-mail
 *    d'avertissement, puis suppression 30 jours plus tard sans reconnexion.
 *    Jamais un compte avec un abonnement payant en cours.
 */
export async function GET(req: Request) {
  const denied = cronSecretGuard(req);
  if (denied) return denied;

  const now = Date.now();
  const report = { loginHistoryPurged: 0, errorsPurged: 0, renewalReminders: 0, inactivityWarnings: 0, accountsDeleted: 0, cosmeticsChecked: 0, cosmeticsRemoved: 0 };

  // 0. Contours et couleurs de nom que le compte n'a plus le droit de porter (abonnement échu ou formule changée).
  try {
    const c = await reconcileAllCosmetics();
    report.cosmeticsChecked = c.checked;
    report.cosmeticsRemoved = c.changed;
  } catch (e) {
    console.error("[data-retention] cosmétiques", (e as Error).message);
  }

  // 1. Purge
  const { count: lh } = await supabaseAdmin
    .from("user_login_history")
    .delete({ count: "exact" })
    .lt("logged_at", new Date(now - 365 * DAY).toISOString());
  report.loginHistoryPurged = lh ?? 0;
  const { count: el } = await supabaseAdmin
    .from("error_logs")
    .delete({ count: "exact" })
    .lt("last_seen", new Date(now - 182 * DAY).toISOString());
  report.errorsPurged = el ?? 0;

  // 2. Rappels de reconduction
  report.renewalReminders = await sendRenewalReminders(now);

  // 3. Comptes inactifs depuis 3 ans (parent ET enfants)
  const threeYears = new Date(now - 3 * 365 * DAY).toISOString();
  const parents = await selectAllPages((from, to) =>
    supabaseAdmin
      .from("users")
      .select("id, auth_id, first_name, email, last_active_at, created_at, inactivity_warned_at")
      .eq("role", "parent")
      .or(`last_active_at.lt.${threeYears},and(last_active_at.is.null,created_at.lt.${threeYears})`)
      .order("id")
      .range(from, to),
  );
  const { data: freePlans } = await supabaseAdmin.from("subscription_plans").select("id").eq("price", 0);
  const freePlanIds = new Set((freePlans ?? []).map((f) => String(f.id)));
  for (const p of parents) {
    if (!p.auth_id) continue;
    // Un enfant actif récemment garde le compte familial.
    const { data: activeChild, error: childError } = await supabaseAdmin
      .from("users").select("id").eq("parent_id", p.id).gte("last_active_at", threeYears).limit(1).maybeSingle();
    // Une lecture en échec ne doit jamais mener à une suppression : ce compte attendra le lendemain.
    if (activeChild || childError) continue;
    // Jamais un abonné payant.
    const { data: subs, error: subError } = await supabaseAdmin
      .from("subscriptions").select("plan_id, stripe_subscription_id").eq("user_id", p.auth_id).in("status", ["active", "trialing", "past_due"]);
    if (subError || subs?.some((sub) => isPayingSubscriber(sub, freePlanIds))) continue;

    // Averti puis revenu entre-temps : l'ancien avertissement ne compte plus.
    const staleWarning = p.inactivity_warned_at && p.last_active_at && new Date(p.last_active_at) > new Date(p.inactivity_warned_at);
    if (!p.inactivity_warned_at || staleWarning) {
      if (!p.email) continue;
      const tmpl = inactivityWarningEmail(p.first_name || "", frDate(new Date(now + 30 * DAY)));
      const sent = await sendEmail({ toEmail: p.email, toName: p.first_name || "", ...tmpl });
      // La date déclenche la suppression 30 jours plus tard : jamais sans avertissement parti.
      if (!sent.success) continue;
      await supabaseAdmin.from("users").update({ inactivity_warned_at: new Date(now).toISOString() }).eq("id", p.id);
      report.inactivityWarnings++;
    } else if (new Date(p.inactivity_warned_at).getTime() < now - 30 * DAY) {
      // Toujours inactif 30 jours après l'avertissement (une reconnexion met
      // last_active_at à jour et fait sortir le compte de cette liste).
      const res = await deleteParentAccount(p.auth_id);
      if (res.ok) report.accountsDeleted++;
    }
  }

  return NextResponse.json(report);
}
