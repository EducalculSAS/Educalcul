import "server-only";
import type { CourseRef, ItemRef } from "@/lib/access/openContent";
import { resolveLevelScope, type CatalogFolder } from "@/lib/childCatalog";
import { loadPublishedCatalog, loadPublishedFolders } from "@/lib/childCatalogLoaders";
import { rowGuard } from "@/lib/validate";

export interface PreviewCatalog {
  folders: { id: number; name: string }[];
  courses: CourseRef[];
  exercises: ItemRef[];
  quizzes: ItemRef[];
}

const isFolder = rowGuard<CatalogFolder>({ id: "number", name: "string" });
const isRef = <T extends { id: string | number }>(v: unknown): v is T => rowGuard<{ id: string | number }>({ id: "id" })(v);

/** Contenus publiés d'un niveau, réduits à ce qu'il faut pour calculer ce qu'une formule ouvre (aperçu admin). */
export async function loadPreviewCatalog(level: string): Promise<PreviewCatalog> {
  const folders = await loadPublishedFolders("course_folders", "id, parent_id, name, grade_level", isFolder, { byDisplayOrder: true });
  const { folderIds } = resolveLevelScope(folders, [level]);
  const [courses, exercises, quizzes] = await Promise.all([
    loadPublishedCatalog<CourseRef>("courses", "id, folder_id, chapter_order, title", { folderIds }, isRef),
    loadPublishedCatalog<ItemRef>("exercises", "id, course_id, display_order, difficulty_level, category", {}, isRef),
    loadPublishedCatalog<ItemRef>("quizzes", "id, course_id, display_order, difficulty_level", {}, isRef),
  ]);
  const ids = new Set(courses.map((c) => String(c.id)));
  const ofLevel = (items: ItemRef[]) => items.filter((i) => i.course_id != null && ids.has(String(i.course_id)));
  const used = new Set(courses.map((c) => c.folder_id));
  return {
    folders: folders.filter((f) => used.has(Number(f.id))).map((f) => ({ id: Number(f.id), name: String(f.name) })),
    courses,
    exercises: ofLevel(exercises),
    quizzes: ofLevel(quizzes),
  };
}
