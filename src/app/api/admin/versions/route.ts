import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { requireRole } from "@/lib/apiAuth";
import { auditLog, AuditAction } from "@/lib/auditLog";
import { invalidateCatalog } from "@/lib/catalogCache";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { UUID_RE } from "@/lib/trash";
import { isVersionKind } from "@/lib/versions";

/**
 * Historique des versions : lister celles d'un contenu (?kind=exercise|quiz|course&id=…) et en remettre une ({ id }).
 * Réservé aux admins. La copie de l'ancienne version est faite par la base elle-même (déclencheur) à chaque modification :
 * aucun enregistrement, d'où qu'il vienne, ne peut y échapper. Remettre une version garde à son tour l'état actuel.
 */

export async function GET(request: Request) {
  try {
    if (!(await requireRole(request, ["admin"]))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind");
    const id = Number(searchParams.get("id"));
    if (!isVersionKind(kind) || !Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "Contenu inconnu" }, { status: 400 });

    const { data, error } = await supabaseAdmin.rpc("list_content_versions", { p_kind: kind, p_id: id });
    if (error) throw error;
    return NextResponse.json({ versions: data ?? [] });
  } catch (error: unknown) {
    console.error("[versions] liste:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

/** Remet une version : { id }. */
export async function POST(request: Request) {
  try {
    const admin = await requireRole(request, ["admin"]);
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id : "";
    if (!UUID_RE.test(id)) return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });

    const { data, error } = await supabaseAdmin.rpc("restore_content_version", { p_id: id });
    if (error) {
      // Nos propres messages (raise exception côté base, code P0001) sont lisibles tels quels ; le reste reste générique.
      const readable = error.code === "P0001" ? error.message : sanitizeErrorMessage(error.message);
      return NextResponse.json({ error: readable }, { status: error.code === "P0001" ? 409 : 500 });
    }
    invalidateCatalog();

    const restored = (data ?? {}) as { kind?: string; original_id?: number; title?: string; saved_at?: string };
    await auditLog({
      action: AuditAction.CONTENT_RESTORED,
      adminId: admin.id,
      targetType: restored.kind ?? "content",
      targetId: restored.original_id != null ? String(restored.original_id) : undefined,
      details: { title: restored.title ?? null, versionSavedAt: restored.saved_at ?? null, fromHistory: true },
    }, request);

    return NextResponse.json({ success: true, restored });
  } catch (error: unknown) {
    console.error("[versions] restauration:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
