import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabaseClient", () => ({ supabaseAdmin: {} }));
vi.mock("@/lib/childCatalogLoaders", () => ({ loadPublishedFolders: vi.fn() }));
vi.mock("@/lib/srs", () => ({ getSrs: vi.fn() }));
vi.mock("@/lib/reviewSession", () => ({ loadSources: vi.fn() }));

import { sortProgramme } from "@/lib/learningPath";

const folder = (id: number, parent_id: number | null, display_order: number) => ({ id, parent_id, name: `D${id}`, display_order });
const folders = [folder(1, null, 1), folder(11, 1, 10), folder(12, 1, 20)];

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
