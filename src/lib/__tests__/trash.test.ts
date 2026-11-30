import { describe, expect, it } from "vitest";
import { TRASH_AREAS, TRASH_KIND_LABELS, UUID_RE, isTrashArea, isTrashFolderKind, trashDaysLeft } from "@/lib/trash";

describe("corbeille", () => {
  it("une corbeille par rubrique, sans types en commun", () => {
    const all = Object.values(TRASH_AREAS).flat();
    expect(new Set(all).size).toBe(all.length);
    expect(TRASH_AREAS.exercises).toContain("exercise");
    expect(TRASH_AREAS.courses).toContain("course");
    expect(TRASH_AREAS.quizzes).toContain("quiz");
    for (const kind of all) expect(TRASH_KIND_LABELS[kind]).toBeTruthy();
  });
  it("reconnaît les rubriques valides seulement", () => {
    expect(isTrashArea("exercises")).toBe(true);
    expect(isTrashArea("toString")).toBe(false);
    expect(isTrashArea("users")).toBe(false);
    expect(isTrashArea(null)).toBe(false);
  });
  it("distingue les dossiers des contenus", () => {
    expect(isTrashFolderKind("exercise_folder")).toBe(true);
    expect(isTrashFolderKind("exercise")).toBe(false);
  });
  it("compte les jours restants avant la suppression définitive", () => {
    const now = Date.parse("2026-11-30T12:00:00Z");
    expect(trashDaysLeft("2026-12-30T12:00:00Z", now)).toBe(30);
    expect(trashDaysLeft("2026-12-01T00:00:00Z", now)).toBe(1);
    expect(trashDaysLeft("2026-11-30T12:00:00Z", now)).toBe(0);
    expect(trashDaysLeft("2026-11-01T00:00:00Z", now)).toBe(0);
    expect(trashDaysLeft("n'importe quoi", now)).toBe(0);
  });
  it("n'accepte que de vrais identifiants", () => {
    expect(UUID_RE.test("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(UUID_RE.test("1; drop table trash_items")).toBe(false);
  });
});
