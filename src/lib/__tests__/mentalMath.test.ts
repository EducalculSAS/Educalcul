import { describe, expect, it } from "vitest";
import { isPrime, factorizationText, primesUpTo } from "@/lib/mentalMath/numbers";
import { checkPoly } from "@/lib/mentalMath/polynomial";
import { checkAnswer } from "@/lib/mentalMath/check";
import { DIFFICULTIES, KIND_IDS, kindOf, makeQuestion } from "@/lib/mentalMath/kinds";
import { activeLevels, normalizeSettings, startLevel } from "@/lib/mentalMath/settings";
import { defaultSkills } from "@/lib/mentalMath/progression";
import { SCHOOL_LEVELS } from "@/lib/constants";

function seeded() {
  let seed = 1;
  return () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
}

describe("calcul mental", () => {
  it("nombres premiers et décomposition", () => {
    expect(primesUpTo(20)).toEqual([2, 3, 5, 7, 11, 13, 17, 19]);
    expect([0, 1, 9, 97].map(isPrime)).toEqual([false, false, false, true]);
    expect(factorizationText(360)).toBe("2³ × 3² × 5");
    expect(factorizationText(999_999_937)).toBe("999999937");
  });

  it("la réponse attendue est acceptée, pour chaque compétence par défaut et aux bornes extrêmes", () => {
    const rand = seeded();
    const extremes = KIND_IDS.flatMap((kind) => {
      const [lo, hi] = kindOf(kind).range;
      return [{ kind, min: lo, max: lo }, { kind, min: lo, max: hi }, { kind, min: hi, max: hi }];
    });
    for (const skill of [...SCHOOL_LEVELS.flatMap((l) => defaultSkills(l.value)), ...normalizeSettings({ levels: { cp: extremes.slice(0, 30) } }).levels.cp, ...extremes]) {
      for (const { id } of DIFFICULTIES) for (let i = 0; i < 60; i++) {
        const q = makeQuestion(skill, id, rand);
        expect(q.prompt + q.solution).not.toMatch(/NaN|undefined|Infinity/);
        expect(checkAnswer(q, q.solution), `${skill.kind} ${skill.min}-${skill.max} ${q.prompt} → ${q.solution}`).toBe("right");
      }
    }
  });

  it("les bornes de la classe sont respectées", () => {
    const rand = seeded();
    for (let i = 0; i < 200; i++) {
      const [a, b] = makeQuestion({ kind: "add", min: 1, max: 5 }, 3, rand).prompt.split(" + ").map(Number);
      expect(Math.max(a, b)).toBeLessThanOrEqual(5);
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

  it("un nombre seul est attendu, virgule comprise", () => {
    const q = { kind: "number" as const, value: -3.5, ask: "", prompt: "", solution: "", explanation: "" };
    expect(["−3,5", "x = -3.5", "3", "1-4", ""].map((a) => checkAnswer(q, a))).toEqual(["right", "right", "wrong", "unreadable", "unreadable"]);
  });

  it("des réglages absents, faux ou anciens reprennent les défauts", () => {
    const s = normalizeSettings({
      tableMax: 99,
      levels: { cp: [{ kind: "inconnu" }, { kind: "tables", min: -4, max: 99 }, { kind: "tables", min: 3, max: 4 }] },
      themes: { soustraction: { enabled: false } },
      pages: { index: { title: " " } },
    });
    expect(s.tableMax).toBe(20);
    expect(s.levels.cp).toEqual([
      { id: "tables-1", kind: "tables", min: 2, max: 20, enabled: true },
      { id: "tables-2", kind: "tables", min: 3, max: 4, enabled: true },
    ]);
    expect(s.levels.ce1.find((k) => k.kind === "sub")?.enabled).toBe(false);
    expect(s.pages.index.title).toContain("calcul mental");
  });

  it("l'élève arrive sur sa classe, sinon sur la plus proche d'avant", () => {
    const levels = activeLevels(normalizeSettings(null));
    expect(startLevel(levels, "ce1")).toBe("ce1");
    expect(startLevel(levels, "terminale-generale-expertes")).toBe("terminale-generale-maths");
    expect(startLevel(levels, null)).toBe("cp");
  });
});
