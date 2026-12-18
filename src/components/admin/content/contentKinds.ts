import type { ContentFolderType } from "@/lib/contentFoldersClient";
import { COURSE_FOLDER_COLORS, FOLDER_COLORS } from "@/components/admin/folderStyle";

/** Ce qui change d'une page admin de contenu à l'autre (cours, exercices,
 * quiz) : routes, clés de cache, libellés. Tout le reste est mutualisé dans
 * les hooks et composants de ce dossier. */
export interface ContentKind {
  /** Type de dossier côté API (`/api/admin/content-folders/<type>`) et type de génération. */
  folderType: ContentFolderType;
  /** Préfixe des clés du cache admin (`invalidateAdminCache(prefix)`). */
  cachePrefix: string;
  /** Route API de la ressource. */
  apiPath: string;
  /** Route API de réordonnancement (`POST { orderedIds }`). */
  reorderPath: string;
  /** Clé du cookie de session qui retient le dossier courant. */
  sessionKey: string;
  /** Clé `dataTransfer` d'un élément glissé (les dossiers utilisent « folderId »). */
  itemDragKey: string;
  /** Message technique (console) quand le déplacement d'un élément échoue. */
  moveItemError: string;
  /** Nom du contenu dans « Un dossier ou un … porte déjà ce nom ». */
  noun: string;
  /** Couleurs proposées pour les dossiers. */
  folderColors: string[];
  /** Question de confirmation avant de supprimer un dossier. */
  deleteFolderPrompt: (name: string) => string;
}

const longDeleteFolderPrompt = (name: string) =>
  `Voulez-vous vraiment supprimer le dossier "${name}" et tout son contenu ?`;

export const COURSES_KIND: ContentKind = {
  folderType: "course",
  cachePrefix: "courses:",
  apiPath: "/api/admin/courses",
  reorderPath: "/api/admin/courses/reorder",
  sessionKey: "admin_courses_folder",
  itemDragKey: "courseId",
  moveItemError: "Failed to move course",
  noun: "cours",
  folderColors: COURSE_FOLDER_COLORS,
  deleteFolderPrompt: (name) => `Supprimer le dossier "${name}" et tout son contenu ?`,
};

export const EXERCISES_KIND: ContentKind = {
  folderType: "exercise",
  cachePrefix: "exercises:",
  apiPath: "/api/admin/exercises",
  reorderPath: "/api/admin/exercises/reorder",
  sessionKey: "admin_exercises_folder",
  itemDragKey: "exerciseId",
  moveItemError: "Failed to move exercise",
  noun: "exercice",
  folderColors: FOLDER_COLORS,
  deleteFolderPrompt: longDeleteFolderPrompt,
};

export const QUIZZES_KIND: ContentKind = {
  folderType: "quiz",
  cachePrefix: "quizzes:",
  apiPath: "/api/admin/quizzes",
  reorderPath: "/api/admin/quizzes/reorder",
  sessionKey: "admin_quizzes_folder",
  itemDragKey: "quizId",
  moveItemError: "Failed to move quiz",
  noun: "quiz",
  folderColors: FOLDER_COLORS,
  deleteFolderPrompt: longDeleteFolderPrompt,
};
