import { NextResponse } from "next/server";
import { invalidateCatalog } from "@/lib/catalogCache";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { requireRole } from "@/lib/apiAuth";
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";
import { folderTable, pickFolderFields, isSelfOrDescendant, folderContents, type FolderType } from "@/lib/contentFolders";
import { deleteItems } from "@/lib/contentItems";
import { summarizeItems } from "@/lib/contentSummary";
import { auditLog, AuditAction } from "@/lib/auditLog";

const SELECT = "id, name, parent_id, status, color, icon, grade_level, display_order, is_system";

export async function PATCH(req: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  try {
    if (!(await requireRole(req, ["admin"]))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { type, id } = await params;
    const table = folderTable(type);
    if (!table) return NextResponse.json({ error: "Type inconnu" }, { status: 404 });
    const folderId = Number(id);
    if (!Number.isFinite(folderId)) return NextResponse.json({ error: "id invalide" }, { status: 400 });

    const body = await req.json().catch(() => ({}));
    const fields = pickFolderFields(body);
    if ("name" in fields) {
      if (typeof fields.name !== "string" || !fields.name.trim()) {
        return NextResponse.json({ error: "Nom invalide" }, { status: 400 });
      }
      fields.name = fields.name.trim();
    }

    // Déplacement : refuser un cycle (dossier dans lui-même ou un descendant).
    if ("parent_id" in fields) {
      const target = fields.parent_id === null ? null : Number(fields.parent_id);
      if (target !== null && !Number.isFinite(target)) {
        return NextResponse.json({ error: "parent_id invalide" }, { status: 400 });
      }
      if (target === folderId || (target !== null && await isSelfOrDescendant(table, folderId, target))) {
        return NextResponse.json({ error: "Déplacement impossible : cycle de dossiers." }, { status: 409 });
      }
      fields.parent_id = target;
    }

    if (Object.keys(fields).length === 0) {
      return NextResponse.json({ error: "Rien à mettre à jour" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.from(table).update(fields).eq("id", folderId).select(SELECT).single();
    if (error) throw error;
    invalidateCatalog();
    return NextResponse.json(data);
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

/** Résumé du contenu d'un dossier, pour la confirmation de suppression. */
export async function GET(req: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  try {
    if (!(await requireRole(req, ["admin"]))) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const { type, id } = await params;
    if (!folderTable(type)) return NextResponse.json({ error: "Type inconnu" }, { status: 404 });
    const folderId = Number(id);
    if (!Number.isInteger(folderId)) return NextResponse.json({ error: "id invalide" }, { status: 400 });

    const { items, subfolders } = await folderContents(type as FolderType, folderId);
    return NextResponse.json(summarizeItems(items, subfolders));
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}

/** `?content=1` : le contenu (sous-dossiers compris) part à la corbeille avec le dossier. Sans lui, seul un dossier vide est supprimé. */
export async function DELETE(req: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  try {
    const admin = await requireRole(req, ["admin"]);
    if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { type, id } = await params;
    const table = folderTable(type);
    if (!table) return NextResponse.json({ error: "Type inconnu" }, { status: 404 });
    const folderId = Number(id);
    if (!Number.isInteger(folderId)) return NextResponse.json({ error: "id invalide" }, { status: 400 });

    const { name, items, subfolders, hasSystemFolder } = await folderContents(type as FolderType, folderId);
    if (hasSystemFolder) return NextResponse.json({ error: "Un dossier système ne peut pas être supprimé." }, { status: 409 });
    if ((items.length || subfolders) && new URL(req.url).searchParams.get("content") !== "1") {
      return NextResponse.json({ error: "Ce dossier n'est pas vide : recommence." }, { status: 409 });
    }

    // Le contenu d'abord : supprimer le dossier en premier le ferait retomber à la racine.
    if (items.length) await deleteItems(type as FolderType, items.map((i) => i.id), admin.id, req);
    const { error } = await supabaseAdmin.from(table).delete().eq("id", folderId);
    if (error) throw error;
    invalidateCatalog();
    await auditLog({
      action: AuditAction.CONTENT_DELETED,
      adminId: admin.id,
      targetType: `${type}_folder`,
      targetId: String(folderId),
      details: { title: name, items: items.length, subfolders },
    }, req);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json({ error: sanitizeErrorMessage(errMessage(error)) }, { status: 500 });
  }
}
