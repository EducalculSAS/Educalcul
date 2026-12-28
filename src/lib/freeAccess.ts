import { cache } from "react";
import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { getLiveSubscription } from "@/lib/subscriptionLive";
import { resolveLevelScope, type CatalogFolder } from "@/lib/childCatalog";
import { loadPublishedCatalog, loadPublishedFolders } from "@/lib/childCatalogLoaders";
import { rowGuard } from "@/lib/validate";
import { visibleLevels } from "@/lib/specialties";

/**
 * Formule gratuite (Découverte) : l'élève n'a accès qu'au PREMIER CHAPITRE de son niveau. Tout le reste est verrouillé
 * ICI, côté serveur : le contenu d'un cours verrouillé (et des exercices et quiz qui en dépendent) n'est jamais envoyé
 * au navigateur. Aucune manipulation de la page (outils de développement, adresse tapée à la main, appel direct) ne
 * peut donc l'afficher : il n'y a rien à dévoiler côté client.
 *
 * « Premier cours » d'un niveau : l'ordre des chapitres recommence dans chaque dossier de thème, on compare donc
 * d'abord le `display_order` des dossiers (du niveau vers le cours), puis `chapter_order`, puis l'identifiant.
 * « Premier chapitre » = les cours du même dossier ET du même `chapter_order` que ce premier cours (un dossier est un
 * thème de plusieurs chapitres ; les leçons d'un même chapitre partagent leur `chapter_order`). Sans `chapter_order`
 * ou sans dossier, seul ce premier cours est ouvert.
 * Un exercice ou un quiz sans cours est verrouillé. Les parents, les admins et les formules payantes ne sont pas concernés.
 */

interface FreeUser { id: number; authId: string; role: string; parentId?: number | null }
type CourseRef = { id: string | number; folder_id: number | null; chapter_order?: number | null };

type FolderRef = { id: number; parent_id: number | null; display_order?: number | null };

const isFolder = rowGuard<CatalogFolder & FolderRef>({ id: "number", name: "string" });
const isCourseRef = rowGuard<CourseRef>({ id: "id" });

/** Rangs (`display_order`) des dossiers traversés, du haut vers le cours ; les dossiers `roots` (niveaux) sont exclus. */
export function folderOrderPath(folders: Map<number, FolderRef>, folderId: number | null, roots?: Set<number>): number[] {
  const path: number[] = [];
  let cur = folderId;
  for (let i = 0; cur != null && i < 20 && !roots?.has(cur); i++) {
    const f = folders.get(cur);
    path.unshift(f?.display_order ?? Number.MAX_SAFE_INTEGER);
    cur = f?.parent_id ?? null;
  }
  return path;
}

export function compareFolderPaths(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}

/** Identifiants des cours du premier chapitre de chaque niveau (`rootIds` : dossiers racine des niveaux). */
export function firstChapterCourseIds(courses: CourseRef[], folders: FolderRef[], rootIds: number[]): Set<string> {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const roots = new Set(rootIds);
  const rootOf = (folderId: number | null): number | null => {
    let cur = folderId;
    for (let i = 0; cur != null && i < 20; i++) {
      if (roots.has(cur)) return cur;
      cur = byId.get(cur)?.parent_id ?? null;
    }
    return null;
  };
  const order = (c: CourseRef) => (typeof c.chapter_order === "number" ? c.chapter_order : Number.MAX_SAFE_INTEGER);
  const compare = (a: CourseRef, b: CourseRef) =>
    compareFolderPaths(folderOrderPath(byId, a.folder_id, roots), folderOrderPath(byId, b.folder_id, roots)) ||
    order(a) - order(b) ||
    String(a.id).localeCompare(String(b.id), "fr", { numeric: true });

  const firstByRoot = new Map<number | null, CourseRef>();
  for (const c of courses) {
    const root = rootOf(c.folder_id);
    const best = firstByRoot.get(root);
    if (!best || compare(c, best) < 0) firstByRoot.set(root, c);
  }
  const open = new Set<string>();
  for (const first of firstByRoot.values()) {
    open.add(String(first.id));
    if (first.folder_id == null || typeof first.chapter_order !== "number") continue;
    for (const c of courses) if (c.folder_id === first.folder_id && c.chapter_order === first.chapter_order) open.add(String(c.id));
  }
  return open;
}

/** Un contenu rattaché à `courseId` est-il ouvert ? `open` vaut `null` hors formule gratuite ; sans cours : verrouillé. */
export function isContentOpen(open: Set<string> | null, courseId: string | number | null | undefined): boolean {
  if (!open) return true;
  return courseId != null && open.has(String(courseId));
}

/** Le compte (ou son parent, pour un élève) a-t-il une formule payante en cours ? */
export async function hasPaidPlan(user: FreeUser): Promise<boolean> {
  const [sub, { data: plans }] = await Promise.all([
    payerAuthId(user).then((authId) => getLiveSubscription(authId)),
    supabaseAdmin.from("subscription_plans").select("id").gt("price", 0),
  ]);
  return !!sub?.plan_id && !!plans?.some((p) => p.id === Number(sub.plan_id));
}

/** Compte dont on lit l'abonnement : celui du parent pour un élève lié. */
async function payerAuthId(user: FreeUser): Promise<string> {
  if (user.role === "child") {
    let parentId = user.parentId;
    if (parentId === undefined) {
      const { data } = await supabaseAdmin.from("users").select("parent_id").eq("id", user.id).maybeSingle();
      parentId = data?.parent_id ?? null;
    }
    if (parentId) {
      const { data: parent } = await supabaseAdmin.from("users").select("auth_id").eq("id", parentId).maybeSingle();
      if (parent?.auth_id) return parent.auth_id;
    }
  }
  return user.authId;
}

/**
 * Cours ouverts à cet élève en formule gratuite. `null` : aucune restriction (formule payante, parent, admin).
 * Sinon l'ensemble des identifiants de cours du premier chapitre de chacun de ses niveaux.
 * Mémorisé le temps d'une page : la mise en page de l'espace élève le lance d'avance.
 */
export const freeCourseIds = cache(async (user: FreeUser): Promise<Set<string> | null> => {
  if (user.role !== "child") return null;

  const [paid, { data: u }, folders] = await Promise.all([
    hasPaidPlan(user),
    supabaseAdmin.from("users").select("grade_level, extra_levels").eq("id", user.id).maybeSingle(),
    loadPublishedFolders("course_folders", "id, parent_id, name, grade_level, display_order", isFolder),
  ]);
  if (paid) return null;
  const scope = resolveLevelScope(folders, visibleLevels(u?.grade_level, u?.extra_levels));
  const courses = await loadPublishedCatalog("courses", "id, folder_id, chapter_order", { folderIds: scope.folderIds }, isCourseRef);

  return firstChapterCourseIds(courses, folders, scope.rootFolderIds ?? (scope.levelFolderId != null ? [scope.levelFolderId] : []));
});

/** Ce cours est-il ouvert à cet élève ? (toujours vrai hors formule gratuite) */
export async function mayOpenCourse(user: FreeUser, courseId: string | number | null | undefined): Promise<boolean> {
  return isContentOpen(await freeCourseIds(user), courseId);
}
