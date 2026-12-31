import { runCronJobs } from "@/lib/cronDispatch";
import { syncEndedSubscriptions } from "@/lib/stripeSync";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { GET as dataRetention } from "@/app/api/cron/data-retention/route";
import { GET as gradePromotion } from "@/app/api/cron/grade-promotion/route";
import { GET as scheduledEmails } from "@/app/api/cron/scheduled-emails/route";

export const maxDuration = 300;

/** Suspensions temporaires échues : le compte redevient « actif » aussi dans les listes et les envois d'e-mails. */
async function liftBans() {
  const { error } = await supabaseAdmin.from("users").update({ status: "active", ban_reason: null, ban_until: null }).lt("ban_until", new Date().toISOString());
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

// Tâches quotidiennes du matin (7 h UTC), enchaînées : suspensions échues levées, abonnements échus relus chez Stripe, purge et engagements de confidentialité, passage de classe, e-mails planifiés.
export async function GET(req: Request) {
  return runCronJobs(req, [
    { name: "lift-bans", run: liftBans },
    { name: "stripe-sync", run: async () => Response.json({ updated: await syncEndedSubscriptions() }) },
    { name: "data-retention", run: dataRetention },
    { name: "grade-promotion", run: gradePromotion },
    { name: "scheduled-emails", run: scheduledEmails },
  ]);
}
