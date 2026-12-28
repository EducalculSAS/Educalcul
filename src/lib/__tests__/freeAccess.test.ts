import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));
vi.mock("@/lib/childCatalogLoaders", () => ({ loadPublishedCatalog: vi.fn(), loadPublishedFolders: vi.fn() }));
vi.mock("@/lib/srs", () => ({ getSrs: vi.fn() }));
vi.mock("@/lib/reviewSession", () => ({ loadSources: vi.fn() }));

import { firstChapterCourseIds, isContentOpen } from "@/lib/freeAccess";
import { sortProgramme } from "@/lib/learningPath";

const folder = (id: number, parent_id: number | null, display_order: number | null) => ({ id, parent_id, name: `D${id}`, display_order });
const course = (id: number, folder_id: number | null, chapter_order: number | null) => ({ id, folder_id, chapter_order });
const open = (courses: ReturnType<typeof course>[], folders: ReturnType<typeof folder>[], roots: number[]) =>
  [...firstChapterCourseIds(courses, folders, roots)].sort();

// Niveau 1 : thèmes 11 (rang 10) et 12 (rang 20) ; niveau 2 : thème 21.
const folders = [folder(1, null, 1), folder(11, 1, 10), folder(12, 1, 20), folder(2, null, 2), folder(21, 2, 10)];

describe("firstChapterCourseIds", () => {
  it("n'ouvre que le premier chapitre du dossier, pas tout le thème", () => {
    expect(open([course(1, 11, 10), course(2, 11, 10), course(3, 11, 30), course(4, 12, 10)], folders, [1])).toEqual(["1", "2"]);
  });

  it("choisit le thème par display_order avant chapter_order et identifiant", () => {
    expect(open([course(1, 12, 10), course(2, 11, 30)], folders, [1])).toEqual(["2"]);
  });

  it("ouvre un premier chapitre par niveau", () => {
    expect(open([course(1, 11, 10), course(2, 11, 20), course(3, 21, 40), course(4, 21, 50)], folders, [1, 2])).toEqual(["1", "3"]);
  });

  it("sans chapter_order, n'ouvre que le premier cours (identifiant comparé comme un nombre)", () => {
    expect(open([course(1000, 11, null), course(999, 11, null)], folders, [1])).toEqual(["999"]);
  });

  it("compare les dossiers imbriqués depuis le niveau", () => {
    const nested = [...folders, folder(30, 1, 5), folder(31, 30, 90)];
    expect(open([course(1, 11, 10), course(2, 31, 70)], nested, [1])).toEqual(["2"]);
  });

  it("un cours sans dossier compte pour lui seul", () => {
    expect(open([course(1, null, 10), course(2, null, 10)], [], [])).toEqual(["1"]);
  });
});

describe("isContentOpen", () => {
  it("verrouille en formule gratuite un contenu sans cours ou d'un cours fermé", () => {
    const ids = new Set(["1"]);
    expect(isContentOpen(ids, 1)).toBe(true);
    expect(isContentOpen(ids, 2)).toBe(false);
    expect(isContentOpen(ids, null)).toBe(false);
    expect(isContentOpen(null, null)).toBe(true);
  });
});

describe("sortProgramme", () => {
  const row = (id: string, folder_id: number, theme_order: number | null, chapter_order: number) =>
    ({ id, title: id, folder_id, chapter_name: null, theme_order, chapter_order, lesson_order: null });

  it("sans theme_order, ne mélange pas les thèmes", () => {
    const sorted = sortProgramme([row("b10", 12, null, 10), row("a30", 11, null, 30), row("a10", 11, null, 10)], folders);
    expect(sorted.map((c) => c.id)).toEqual(["a10", "a30", "b10"]);
  });

  it("garde l'ordre de theme_order quand il existe", () => {
    const sorted = sortProgramme([row("x", 11, 2, 10), row("y", 12, 1, 30), row("z", 11, null, 1)], folders);
    expect(sorted.map((c) => c.id)).toEqual(["y", "x", "z"]);
  });
});
