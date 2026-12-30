import "server-only";
import { cache } from "react";
import { getAccount } from "@/lib/access/account";
import { buildContentAccess, type ContentAccess, type CourseRef, type ItemRef } from "@/lib/access/openContent";
import { resolveLevelScope, type CatalogFolder } from "@/lib/childCatalog";
import { loadPublishedCatalog, loadPublishedFolders } from "@/lib/childCatalogLoaders";
import { visibleLevels } from "@/lib/specialties";
import { rowGuard } from "@/lib/validate";

/**
 * Cours, exercices et quiz ouverts à un compte. Tout est décidé ici, côté serveur : un contenu fermé n'est jamais
 * envoyé au navigateur. Dès qu'une limite s'applique, un exercice ou un quiz sans cours est fermé.
 */

export { buildContentAccess, openCourses, openItemIds } from "@/lib/access/openContent";
export type { ContentAccess, ItemRef } from "@/lib/access/openContent";

const isFolder = rowGuard<CatalogFolder>({ id: "number", name: "string" });
const isRef = <T extends { id: string | number }>(v: unknown): v is T => rowGuard<{ id: string | number }>({ id: "id" })(v);

export const getContentAccess = cache(async (authId: string): Promise<ContentAccess> => {
  const account = await getAccount(authId);
  const { rules } = account;
  if (Math.max(rules.courses_per_chapter, rules.exercises_per_course, rules.quizzes_per_course) < 0) return buildContentAccess(rules, [], [], []);

  const folders = await loadPublishedFolders("course_folders", "id, parent_id, name, grade_level", isFolder);
  const { folderIds } = resolveLevelScope(folders, visibleLevels(account.gradeLevel, account.extraLevels));
  const [courses, exercises, quizzes] = await Promise.all([
    loadPublishedCatalog<CourseRef>("courses", "id, folder_id, chapter_order, title", { folderIds }, isRef),
    loadPublishedCatalog<ItemRef>("exercises", "id, course_id, display_order, difficulty_level, category", {}, isRef),
    loadPublishedCatalog<ItemRef>("quizzes", "id, course_id, display_order, difficulty_level", {}, isRef),
  ]);
  return buildContentAccess(rules, courses, exercises, quizzes);
});
