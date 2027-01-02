import { describe, expect, it } from "vitest";
import { isPrime, factorizationText, primesUpTo } from "@/lib/mentalMath/numbers";
import { checkPoly } from "@/lib/mentalMath/polynomial";
import { checkAnswer, makeQuestion, DIFFICULTIES } from "@/lib/mentalMath/questions";
import { THEME_IDS } from "@/lib/mentalMath/themes";
import { normalizeSettings } from "@/lib/mentalMath/settings";

describe("calcul mental", () => {
  it("nombres premiers et décomposition", () => {
    expect(primesUpTo(20)).toEqual([2, 3, 5, 7, 11, 13, 17, 19]);
    expect([0, 1, 9, 97].map(isPrime)).toEqual([false, false, false, true]);
    expect(factorizationText(360)).toBe("2³ × 3² × 5");
    expect(factorizationText(999_999_937)).toBe("999999937");
  });

  it("la réponse attendue de chaque question est acceptée", () => {
    let seed = 1;
    const rand = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
    for (const theme of THEME_IDS) for (const { id } of DIFFICULTIES) for (let i = 0; i < 200; i++) {
      const q = makeQuestion(theme, id, rand);
      expect(checkAnswer(q, q.solution), `${theme} ${id} ${q.prompt} → ${q.solution}`).toBe("right");
    }
  });

  it("exige la forme demandée", () => {
    expect(checkPoly("x^2+5x+6", [6, 5, 1], "expand")).toBe("right");
    expect(checkPoly("(x+2)(x+3)", [6, 5, 1], "expand")).toBe("form");
    expect(checkPoly("x²+2x+3x+6", [6, 5, 1], "expand")).toBe("form");
    expect(checkPoly("(x+3)(x+2)", [6, 5, 1], "factor")).toBe("right");
    expect(checkPoly("x²+5x+6", [6, 5, 1], "factor")).toBe("form");
    expect(checkPoly("3(2x+5)", [15, 6], "factor")).toBe("right");
    expect(checkPoly("6x+15", [15, 6], "factor")).toBe("form");
    expect(checkPoly("x+", [15, 6], "factor")).toBe("unreadable");
    expect(checkPoly("x^999999", [15, 6], "factor")).toBe("unreadable");
  });

  it("un nombre seul est attendu", () => {
    const q = { kind: "number" as const, value: -3, ask: "", prompt: "", solution: "", explanation: "" };
    expect(["−3", "x = -3", "3", "1-4", ""].map((a) => checkAnswer(q, a))).toEqual(["right", "right", "wrong", "unreadable", "unreadable"]);
  });

  it("des réglages absents ou faux reprennent les défauts", () => {
    const s = normalizeSettings({ tableMax: 99, themes: { addition: { enabled: false, levels: ["cp", "inconnu"] } }, pages: { index: { title: " " } } });
    expect(s.tableMax).toBe(20);
    expect(s.themes.addition).toEqual({ enabled: false, levels: ["cp"] });
    expect(s.themes.division.enabled).toBe(true);
    expect(s.pages.index.title).toContain("Calcul mental");
  });
});
