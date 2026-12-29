import { compareCourseOrder } from "@/lib/courseOrder";

interface Folder {
  id: number; parent_id: number | null; name: string;
  color?: string; icon?: string; grade_level?: string; display_order?: number | null;
}

interface Item {
  folder_id: number | null;
  course_id?: string | number | null;
  courses?: { title?: string; chapter_order?: number | null };
}

const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();

/**
 * Catalogue élève (exercices, quiz) : les contenus liés à un cours sont rangés dans un dossier au nom de ce cours,
 * sous leur dossier de chapitre. Ce dossier n'existe qu'à l'affichage (id négatif, stable d'une visite à l'autre).
 */
export function groupByCourse<F extends Folder, I extends Item>(folders: F[], items: I[]) {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const virtual = new Map<number, { folder: Folder; chapter_order?: number | null; title: string }>();

  const grouped = items.map((item) => {
    const parent = item.folder_id == null ? undefined : byId.get(item.folder_id);
    const courseId = Number(item.course_id);
    const title = item.courses?.title;
    if (!parent || !courseId || !title) return item;

    // Un dossier réel porte déjà le nom du cours : on s'en sert, plutôt que d'en afficher deux identiques.
    const name = plain(title);
    const real = plain(parent.name) === name ? parent : folders.find((f) => f.parent_id === parent.id && plain(f.name) === name);
    if (real) return { ...item, folder_id: real.id };

    const id = -(parent.id * 1_000_000 + courseId);
    virtual.set(id, {
      title,
      chapter_order: item.courses?.chapter_order,
      // MAX_SAFE_INTEGER : après les dossiers réels ; à égalité, le tri stable garde l'ordre des cours.
      folder: {
        id, parent_id: parent.id, name: title, color: parent.color,
        grade_level: parent.grade_level, display_order: Number.MAX_SAFE_INTEGER,
      },
    });
    return { ...item, folder_id: id };
  });

  const courseFolders = [...virtual.values()].sort(compareCourseOrder).map((v) => v.folder);
  return { folders: [...folders, ...courseFolders], items: grouped };
}
