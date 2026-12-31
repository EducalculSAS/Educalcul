import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabaseClient", () => ({
  supabaseAdmin: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { grade_level: "cm1" } }) }) }) }) },
}));

import { courseLevelFromFolder, statusFields } from "@/lib/contentItems";
import { subtreeIds, summarizeItems } from "@/lib/contentSummary";

describe("actions en masse sur les contenus", () => {
  it("prend le dossier et tous ses descendants, sans ses voisins", () => {
    const folders = [
      { id: 4, parent_id: 2 },
      { id: 1, parent_id: null },
      { id: 2, parent_id: 1 },
      { id: 3, parent_id: null },
    ];
    expect(subtreeIds(folders, 1)).toEqual([1, 2, 4]);
  });

  it("compte les publiés et ne montre que les premiers titres", () => {
    const items = Array.from({ length: 7 }, (_, i) => ({ title: `T${i}`, status: i < 2 ? "published" : "draft" }));
    expect(summarizeItems(items, 1)).toEqual({ total: 7, published: 2, titles: ["T0", "T1", "T2", "T3", "T4"], subfolders: 1 });
  });

  it("publie comme l'action unitaire (is_published absent des quiz)", () => {
    expect(statusFields("course", "published")).toEqual({ status: "published", is_published: true });
    expect(statusFields("exercise", "draft")).toEqual({ status: "draft", is_published: false });
    expect(statusFields("quiz", "published")).toEqual({ status: "published" });
  });

  it("donne au cours déplacé le niveau de son dossier, rien à la racine", async () => {
    expect(await courseLevelFromFolder(37)).toEqual({ level: "cm1" });
    expect(await courseLevelFromFolder(null)).toEqual({});
  });
});
