import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { requireRole } from "@/lib/apiAuth";
import { auditLog, AuditAction } from "@/lib/auditLog";
import { revalidatePublicPages } from "@/lib/revalidatePublic";
import { sanitizeErrorMessage } from "@/lib/safeError";
import { planFeaturesOf, RULE_FIELDS, rulesFromPlan, validateRules } from "@/lib/access/rules";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Réglages possibles et, par formule, les droits appliqués (`rules`) et ce qui a été réglé à la main (`saved`). */
export async function GET(req: Request) {
  if (!(await requireRole(req, ["admin"]))) return fail("Unauthorized", 403);
  const { data, error } = await supabaseAdmin.from("subscription_plans").select("id, name, price, billing_interval, features").order("sort_order").order("id");
  if (error) return fail(sanitizeErrorMessage(error.message), 500);
  return NextResponse.json({
    fields: RULE_FIELDS,
    plans: (data ?? []).map(({ features, ...plan }) => ({ ...plan, rules: rulesFromPlan({ ...plan, features }), saved: planFeaturesOf({ features }).rules ?? {} })),
  });
}

/** `{ planIds, rules }` : remplace les réglages de ces formules (`rules: {}` = valeurs par défaut). */
export async function PUT(req: Request) {
  const admin = await requireRole(req, ["admin"]);
  if (!admin) return fail("Unauthorized", 403);
  const body = await req.json().catch(() => null);
  const planIds: number[] = Array.isArray(body?.planIds) ? body.planIds.filter(Number.isInteger) : [];
  if (!planIds.length) return fail("Aucune formule choisie.", 400);
  const checked = validateRules(body.rules);
  if ("error" in checked) return fail(checked.error, 400);

  const { data: plans, error } = await supabaseAdmin.from("subscription_plans").select("id, features").in("id", planIds);
  if (error) return fail(sanitizeErrorMessage(error.message), 500);
  const results = await Promise.all(
    (plans ?? []).map((p) =>
      supabaseAdmin.from("subscription_plans").update({ features: { ...planFeaturesOf(p), rules: checked.rules }, updated_at: new Date().toISOString() }).eq("id", p.id),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) return fail(sanitizeErrorMessage(failed.error.message), 500);

  await auditLog({ action: AuditAction.SUBSCRIPTION_CHANGED, adminId: admin.id, targetType: "plan_rules", targetId: planIds.join(","), details: { rules: checked.rules } }, req);
  revalidatePublicPages();
  return NextResponse.json({ success: true });
}
