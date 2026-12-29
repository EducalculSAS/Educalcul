import { describe, expect, it } from "vitest";
import { groupByCourse } from "@/lib/courseFolders";

const folders = [
  { id: 1, parent_id: null, name: "3ème" },
  { id: 2, parent_id: 1, name: "Nombres & calculs" },
  { id: 3, parent_id: 2, name: "Statistiques" },
];
const item = (folder_id: number | null, course_id: number | null, title?: string, chapter_order?: number) =>
  ({ folder_id, course_id, courses: title ? { title, chapter_order } : undefined });

describe("groupByCourse", () => {
  it("range les contenus d'un cours dans un dossier à son nom, dans l'ordre des cours", () => {
    const res = groupByCourse(folders, [item(2, 20, "Équations", 60), item(2, 10, "Calcul littéral", 50), item(2, 10, "Calcul littéral", 50)]);
    const added = res.folders.slice(folders.length);
    expect(added.map((f) => [f.name, f.parent_id])).toEqual([["Calcul littéral", 2], ["Équations", 2]]);
    expect(res.items.map((i) => i.folder_id)).toEqual([added[1].id, added[0].id, added[0].id]);
  });

  it("laisse les contenus sans cours, et réutilise un dossier qui porte déjà le nom du cours", () => {
    const res = groupByCourse(folders, [item(2, null), item(2, 30, "Statistiques"), item(3, 30, "Statistiques")]);
    expect(res.folders).toEqual(folders);
    expect(res.items.map((i) => i.folder_id)).toEqual([2, 3, 3]);
  });
});
