import { NextResponse } from "next/server";
import { requireRole } from "@/lib/apiAuth";
import { supabaseAdmin } from "@/lib/supabaseClient";

/**
 * Pastilles rouges du menu admin (tickets, signalements, erreurs, paiements en
 * retard). Remplace les bandeaux d'alerte du tableau de bord : le nombre à
 * traiter est visible sur chaque entrée du menu, sur toutes les pages.
 */
export async function GET(req: Request) {
  const admin = await requireRole(req, ["admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const head = { count: "exact" as const, head: true };
  const [tickets, reports, errors, pastDue] = await Promise.all([
    supabaseAdmin.from("support_tickets").select("id", head).eq("status", "Ouvert").eq("is_archived", false),
    supabaseAdmin.from("forum_reports").select("id", head).eq("status", "pending"),
    supabaseAdmin.from("error_logs").select("id", head).eq("resolved", false),
    supabaseAdmin.from("subscriptions").select("id", head).eq("status", "past_due"),
  ]);
  const out = { tickets: tickets.count ?? 0, reports: reports.count ?? 0, errors: errors.count ?? 0, pastDue: pastDue.count ?? 0 };
  return NextResponse.json(out);
}
