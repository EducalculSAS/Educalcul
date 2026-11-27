import { describe, expect, it } from "vitest";
import { DIFFICULTY_TONES, difficultyBorderClass, normalizeDifficulty } from "@/lib/difficultyLevels";

describe("contour de difficulté", () => {
  it("donne une couleur par palier, quelle que soit l'écriture en base", () => {
    expect(difficultyBorderClass("easy")).toBe(DIFFICULTY_TONES.facile.border);
    expect(difficultyBorderClass("medium")).toBe(DIFFICULTY_TONES.moyen.border);
    expect(difficultyBorderClass("hard")).toBe(DIFFICULTY_TONES.difficile.border);
    expect(difficultyBorderClass("avancé")).toBe(DIFFICULTY_TONES.avance.border);
  });
  it("quatre paliers, quatre couleurs différentes", () => {
    const borders = Object.values(DIFFICULTY_TONES).map((t) => t.border);
    expect(new Set(borders).size).toBe(4);
  });
  it("sans difficulté renseignée : contour doré habituel, jamais « facile » par défaut", () => {
    for (const none of [null, undefined, ""]) {
      expect(difficultyBorderClass(none)).toContain("197,161,72");
    }
    expect(normalizeDifficulty(null)).toBe("facile"); // comportement de contrôle d'accès inchangé
  });
});
