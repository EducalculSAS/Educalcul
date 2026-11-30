import { describe, expect, it } from "vitest";
import { isVersionKind, versionSizeLabel } from "@/lib/versions";

describe("historique des versions", () => {
  it("ne reconnaît que les trois contenus qui ont un historique", () => {
    expect(isVersionKind("exercise")).toBe(true);
    expect(isVersionKind("quiz")).toBe(true);
    expect(isVersionKind("course")).toBe(true);
    expect(isVersionKind("user")).toBe(false);
    expect(isVersionKind("exercises")).toBe(false);
    expect(isVersionKind(undefined)).toBe(false);
  });

  it("dit ce que contenait une version", () => {
    expect(versionSizeLabel("exercise", 0)).toBe("vide");
    expect(versionSizeLabel("exercise", 1)).toBe("1 question");
    expect(versionSizeLabel("quiz", 10)).toBe("10 questions");
    expect(versionSizeLabel("course", 1)).toBe("1 leçon");
    expect(versionSizeLabel("course", 4)).toBe("4 leçons");
  });
});
