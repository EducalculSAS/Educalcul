import { supabaseAdmin } from "@/lib/supabaseClient";
import { auditLog, AuditAction } from "@/lib/auditLog";
import { invalidateCatalog } from "@/lib/catalogCache";
import { exerciseBlockingProblems, quizBlockingProblems } from "@/lib/contentIntegrity";
import { isPublishedStatus } from "@/lib/contentSummary";
import type { FolderType } from "@/lib/contentFolders";

/** Écritures communes aux routes unitaires et aux actions en masse sur les cours, exercices et quiz. */

const TABLES = { course: "courses", exercise: "exercises", quiz: "quizzes" } as const;
/** Une requête trop longue (adresse ou délai de la base) échoue : les grands lots sont découpés. */
const CHUNK = 200;

const chunks = <T>(values: T[]) =>
  Array.from({ length: Math.ceil(values.length / CHUNK) }, (_, i) => values.slice(i * CHUNK, (i + 1) * CHUNK));

export function statusFields(type: FolderType, status: string): Record<string, unknown> {
  if (type === "quiz") return { status };
  return { status, is_published: type === "course" ? status === "published" : isPublishedStatus(status) };
}

export function publishProblems(type: FolderType, content: unknown): string[] {
  if (type === "exercise") return exerciseBlockingProblems(content);
  return type === "quiz" ? quizBlockingProblems(content) : [];
}

export interface ItemRow {
  id: number;
  title: string | null;
  status: string | null;
  content_json?: unknown;
}

export async function readItems(type: FolderType, column: "id" | "folder_id", values: (number | string)[], withContent = false) {
  const rows: ItemRow[] = [];
  for (const part of chunks(values)) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabaseAdmin
        .from(TABLES[type])
        .select(withContent ? "id, title, status, content_json" : "id, title, status")
        .in(column, part)
        .order("id")
        .range(from, from + 999)
        .returns<ItemRow[]>();
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
  }
  return rows;
}

/** Un journal par élément : c'est ce qui permet de savoir ce qui a été retouché à la main. */
async function logEach(type: FolderType, rows: ItemRow[], action: AuditAction, adminId: number, request: Request, extra: object = {}) {
  for (const part of chunks(rows)) {
    await Promise.all(
      part.map((row) =>
        auditLog({ action, adminId, targetType: type, targetId: String(row.id), details: { title: row.title, ...extra } }, request),
      ),
    );
  }
}

/** Suppression normale : le déclencheur de la base copie chaque ligne dans la corbeille. */
export async function deleteItems(type: FolderType, ids: (number | string)[], adminId: number, request: Request) {
  const rows = await readItems(type, "id", ids);
  for (const part of chunks(ids)) {
    const { error } = await supabaseAdmin.from(TABLES[type]).delete().in("id", part);
    if (error) throw error;
  }
  invalidateCatalog();
  await logEach(type, rows, AuditAction.CONTENT_DELETED, adminId, request);
}

/** Un cours déplacé prend le niveau de son nouveau dossier : sinon il est rangé en CM1 mais reste réservé au CM2. */
export async function courseLevelFromFolder(folderId: number | null): Promise<{ level?: string }> {
  if (folderId === null) return {};
  const { data } = await supabaseAdmin.from("course_folders").select("grade_level").eq("id", folderId).maybeSingle();
  return data?.grade_level ? { level: data.grade_level } : {};
}

/** Change le dossier ou le statut de plusieurs éléments. La publication doit avoir été contrôlée avant (`publishProblems`). */
export async function updateItems(
  type: FolderType,
  ids: number[],
  change: { folderId: number | null } | { status: "draft" | "published" },
  adminId: number,
  request: Request,
) {
  const fields: Record<string, unknown> = "status" in change ? statusFields(type, change.status) : { folder_id: change.folderId };
  if (type === "course" && "folderId" in change) Object.assign(fields, await courseLevelFromFolder(change.folderId));
  if (type !== "course") fields.updated_at = new Date().toISOString();
  const rows = await readItems(type, "id", ids);
  for (const part of chunks(ids)) {
    const { error } = await supabaseAdmin.from(TABLES[type]).update(fields).in("id", part);
    if (error) throw error;
  }
  invalidateCatalog();
  const published = "status" in change && change.status === "published";
  await logEach(type, rows, published ? AuditAction.CONTENT_PUBLISHED : AuditAction.CONTENT_UPDATED, adminId, request, {
    ...("status" in change && { status: change.status }),
    updatedFields: Object.keys(fields),
  });
}
