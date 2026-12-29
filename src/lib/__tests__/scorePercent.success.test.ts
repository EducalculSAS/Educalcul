import { describe, expect, it } from "vitest";
import { averagePercent, successRate } from "@/lib/scorePercent";

describe("réussite d'un élève", () => {
  it("compte les tentatives notées, pas celles en cours ou à corriger", () => {
    expect(successRate([{ passed: true }, { passed: false }, { passed: null }])).toBe(50);
    expect(successRate([{ passed: null }])).toBeNull();
    expect(averagePercent([{ score_percent: 80 }, { score_percent: 0 }, { score_percent: null }])).toBe(40);
    expect(averagePercent([])).toBeNull();
  });
});
