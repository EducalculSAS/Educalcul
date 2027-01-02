import { NextResponse } from "next/server";
import { requireRole } from "@/lib/apiAuth";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sanitizeErrorMessage } from "@/lib/safeError";
import { auditLog, AuditAction } from "@/lib/auditLog";
import { revalidatePublicPages } from "@/lib/revalidatePublic";
import { normalizeSettings, SETTINGS_KEY } from "@/lib/mentalMath/settings";

/** Enregistre les réglages du calcul mental (thèmes, classes, tables, textes publics). Admin uniquement ; journalisé. */
export async function PUT(req: Request) {
  const admin = await requireRole(req, ["admin"]);
  if (!admin) return NextResponse.json({ error: "Réservé aux administrateurs" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Réglages illisibles" }, { status: 400 });
  const settings = normalizeSettings(body);

  const { error } = await supabaseAdmin
    .from("app_settings")
    .upsert({ key: SETTINGS_KEY, value: settings, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) return NextResponse.json({ error: sanitizeErrorMessage(error.message) }, { status: 500 });

  revalidatePublicPages();
  await auditLog({ action: AuditAction.CONTENT_UPDATED, adminId: admin.id, targetType: SETTINGS_KEY, details: { tableMax: settings.tableMax } }, req).catch(() => {});
  return NextResponse.json({ settings });
}
