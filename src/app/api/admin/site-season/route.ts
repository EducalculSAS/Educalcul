import { NextResponse } from "next/server";
import { requireRole, requireSuperAdmin } from "@/lib/apiAuth";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sanitizeErrorMessage } from "@/lib/safeError";
import { auditLog, AuditAction } from "@/lib/auditLog";
import { DEFAULT_SITE_SEASON, normalizeSiteSeason, validateSiteSeason } from "@/lib/season";
import { SITE_SEASON_KEY, invalidateSiteSeasonCache } from "@/lib/siteSeason";

/** Réglage du thème du site (le même pour tout le monde) et dates du mode « Automatique ». */
export async function GET(req: Request) {
  const admin = await requireRole(req, ["admin"]);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  const { data, error } = await supabaseAdmin.from("app_settings").select("value, updated_at").eq("key", SITE_SEASON_KEY).maybeSingle();
  if (error) return NextResponse.json({ error: sanitizeErrorMessage(error.message) }, { status: 500 });
  return NextResponse.json({ site: data ? normalizeSiteSeason(data.value) : DEFAULT_SITE_SEASON, updated_at: data?.updated_at ?? null });
}

/**
 * Enregistre le thème et le calendrier : `{ mode, calendar }`. Super admin uniquement (le réglage change l'apparence du site pour
 * tous les utilisateurs) ; journalisé.
 */
export async function PUT(req: Request) {
  const admin = await requireSuperAdmin(req);
  if (!admin) return NextResponse.json({ error: "Réservé aux super admins" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const checked = validateSiteSeason(body);
  if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 });

  const updatedAt = new Date().toISOString();
  const { error } = await supabaseAdmin.from("app_settings").upsert({ key: SITE_SEASON_KEY, value: checked.value, updated_at: updatedAt }, { onConflict: "key" });
  if (error) return NextResponse.json({ error: sanitizeErrorMessage(error.message) }, { status: 500 });

  invalidateSiteSeasonCache();
  await auditLog({ action: AuditAction.CONTENT_UPDATED, adminId: admin.id, targetType: "site_season", details: { mode: checked.value.mode } }, req).catch(() => {});
  return NextResponse.json({ success: true, site: checked.value, updated_at: updatedAt });
}
