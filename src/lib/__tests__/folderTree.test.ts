import { describe, expect, it } from "vitest";
import type { ContentFolder } from "@/lib/contentFoldersClient";
import { folderTreeRows } from "@/lib/folderTree";

const folder = (id: number, name: string, parent_id: number | null = null): ContentFolder =>
  ({ id, name, parent_id, status: "draft", color: null, icon: null, grade_level: null, display_order: null, is_system: false });
const folders = [folder(1, "3ème"), folder(2, "CE1"), folder(3, "CP"), folder(4, "Équations", 1), folder(5, "Bilans", 4)];
const names = (expanded: number[], search = "") => folderTreeRows(folders, new Set(expanded), search).map((r) => r.folder.name);

describe("folderTreeRows", () => {
  it("replie tout au départ, niveaux dans l'ordre scolaire", () => {
    expect(names([])).toEqual(["CP", "CE1", "3ème"]);
  });
  it("ne montre que les enfants des dossiers dépliés", () => {
    expect(names([1])).toEqual(["CP", "CE1", "3ème", "Équations"]);
    expect(folderTreeRows(folders, new Set([1, 4]), "").map((r) => r.depth)).toEqual([0, 0, 0, 1, 2]);
  });
  it("cherche sans accents ni majuscules et garde les parents, dépliés", () => {
    expect(names([], "EQUA")).toEqual(["3ème", "Équations"]);
    expect(names([], "bilan")).toEqual(["3ème", "Équations", "Bilans"]);
    expect(names([], "zzz")).toEqual([]);
  });
});
