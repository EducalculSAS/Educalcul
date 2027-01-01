import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { requireRole } from "@/lib/apiAuth";
import { auditLog, AuditAction } from "@/lib/auditLog";
import { invalidateCatalog } from "@/lib/catalogCache";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { TRASH_AREAS, UUID_RE, isTrashArea } from "@/lib/trash";

/**
 * Corbeille des contenus : lister (une corbeille par rubrique), restaurer, supprimer définitivement, vider.
 * Réservé aux admins. La copie dans la corbeille est faite par la base elle-même (déclencheur), pas par ce code :
 * aucune suppression, d'où qu'elle vienne, ne peut y échapper.
 */

export async function GET(request: Request) {
  try {
    if (!(await requireRole(request, ["admin"]))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { searchParams } = new URL(request.url);
    const area = searchParams.get("area");
    if (!isTrashArea(area)) return NextResponse.json({ error: "Rubrique inconnue" }, { status: 400 });
    const kinds = [...TRASH_AREAS[area]];
    const now = new Date().toISOString();

    if (searchParams.get("count")) {
      const { count, error } = await supabaseAdmin.from("trash_items").select("id", { count: "exact", head: true }).in("kind", kinds).gt("purge_at", now);
      if (error) throw error;
      // `at` : borne du « Supprimer tout » ; ce qui arrive après n'a pas été compté et reste.
      return NextResponse.json({ count: count ?? 0, at: now });
    }

    const { data, error } = await supabaseAdmin
      .from("trash_items")
      .select("id, kind, original_id, title, level, deleted_at, purge_at")
      .in("kind", kinds)
      .gt("purge_at", now)
      .order("deleted_at", { ascending: false })
      .limit(1000);
    if (error) throw error;
    return NextResponse.json({ items: data ?? [] });
  } catch (error: unknown) {
    console.error("[trash] liste:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

/** Restaure un élément : { id }. */
export async function POST(request: Request) {
  try {
    const admin = await requireRole(request, ["admin"]);
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const body = await request.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id : "";
    if (!UUID_RE.test(id)) return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });

    const { data, error } = await supabaseAdmin.rpc("restore_trash_item", { p_id: id });
    if (error) {
      // Nos propres messages (raise exception côté base, code P0001) sont lisibles tels quels ; le reste reste générique.
      const readable = error.code === "P0001" ? error.message : sanitizeErrorMessage(error.message);
      return NextResponse.json({ error: readable }, { status: error.code === "P0001" ? 409 : 500 });
    }
    invalidateCatalog();

    const restored = (data ?? {}) as { kind?: string; original_id?: number; title?: string; links_reset?: string[]; student_rows_restored?: number };
    await auditLog({
      action: AuditAction.CONTENT_RESTORED,
      adminId: admin.id,
      targetType: restored.kind ?? "content",
      targetId: restored.original_id != null ? String(restored.original_id) : undefined,
      details: { title: restored.title ?? null, linksReset: restored.links_reset ?? [] },
    }, request);

    return NextResponse.json({ success: true, restored });
  } catch (error: unknown) {
    console.error("[trash] restauration:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

/** Supprime définitivement : ?id=<élément> ou ?area=<rubrique>&all=1&before=<date> (la corbeille de la rubrique, telle qu'elle était à cette date). */
export async function DELETE(request: Request) {
  try {
    const admin = await requireRole(request, ["admin"]);
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const area = searchParams.get("area");

    if (id) {
      if (!UUID_RE.test(id)) return NextResponse.json({ error: "Identifiant invalide" }, { status: 400 });
      const { data: existing } = await supabaseAdmin.from("trash_items").select("kind, original_id, title").eq("id", id).maybeSingle();
      if (!existing) return NextResponse.json({ error: "Élément introuvable dans la corbeille" }, { status: 404 });
      const { error } = await supabaseAdmin.from("trash_items").delete().eq("id", id);
      if (error) throw error;
      await auditLog({ action: AuditAction.CONTENT_PURGED, adminId: admin.id, targetType: existing.kind, targetId: String(existing.original_id), details: { title: existing.title } }, request);
      return NextResponse.json({ success: true, deleted: 1 });
    }

    const before = searchParams.get("before") ?? "";
    if (isTrashArea(area) && searchParams.get("all") === "1" && !Number.isNaN(Date.parse(before))) {
      const kinds = [...TRASH_AREAS[area]];
      const { count, error } = await supabaseAdmin.from("trash_items").delete({ count: "exact" }).in("kind", kinds).lte("deleted_at", before);
      if (error) throw error;
      const deleted = count ?? 0;
      await auditLog({ action: AuditAction.CONTENT_PURGED, adminId: admin.id, targetType: `trash:${area}`, details: { emptied: true, deleted } }, request);
      return NextResponse.json({ success: true, deleted });
    }

    return NextResponse.json({ error: "Précisez un élément (id) ou une rubrique à vider (area + all=1 + before)" }, { status: 400 });
  } catch (error: unknown) {
    console.error("[trash] suppression définitive:", error);
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
