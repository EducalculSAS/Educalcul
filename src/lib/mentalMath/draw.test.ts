import { describe, expect, it } from "vitest";
import { drawQuestion, questionKey } from "./draw";
import { KIND_IDS, kindOf } from "./kinds";

describe("tirage des questions", () => {
  it("ne redonne pas une question tant qu'il en reste, ni la même deux fois de suite ensuite", () => {
    // Table de 7 : neuf questions possibles.
    const skill = { kind: "tables", min: 7, max: 7 } as const;
    const seen = new Set<string>();
    const keys = Array.from({ length: 200 }, () => questionKey(drawQuestion(skill, 3, seen)));
    expect(new Set(keys.slice(0, 9)).size).toBe(9);
    expect(keys.some((k, i) => k === keys[i + 1])).toBe(false);
  });
  it("ne répète jamais deux fois de suite, pour chaque compétence en facile", () => {
    for (const kind of KIND_IDS) {
      const [min, max] = kindOf(kind).range;
      const seen = new Set<string>();
      let last = "";
      for (let i = 0; i < 60; i++) {
        const key = questionKey(drawQuestion({ kind, min, max }, 1, seen));
        expect(key, kind).not.toBe(last);
        last = key;
      }
    }
  });
  it("tient deux sommes inversées pour la même question", () => {
    expect(questionKey({ ask: "Calcule", prompt: "3 + 4" })).toBe(questionKey({ ask: "Calcule", prompt: "4 + 3" }));
  });
});
