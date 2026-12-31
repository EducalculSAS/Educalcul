import { describe, expect, it } from "vitest";
import { blankMatches, sameAnswer } from "@/lib/blankAnswer";

describe("réponse d'un trou", () => {
  it("virgule et point décimaux se valent", () => {
    expect(blankMatches("4,5", "4.5")).toBe(true);
    expect(blankMatches("quatre|-4.5", " -4,5 ")).toBe(true);
  });

  it("une virgule de liste ou d'intervalle n'est pas un point", () => {
    expect(sameAnswer("(1,2)", "(1.2)")).toBe(false);
    expect(sameAnswer("1, 2", "1.2")).toBe(false);
    expect(sameAnswer("1,2,3", "1.2.3")).toBe(false);
  });
});

describe("saisies de téléphone et réponses en formule", () => {
  it.each([
    ["12,5", "12,50"], ["3000", "3 000"], ["l'aire", "l\u2019aire"], ["-3", "\u22123"],
    ["$-\\frac{2}{3}$", "-2/3"], ["$1{,}5$", "1,5"],
  ])("%s accepte %s", (expected, given) => expect(blankMatches(expected, given)).toBe(true));
  it("ne confond pas deux nombres séparés par un espace", () => expect(blankMatches("12", "1 2")).toBe(false));
});
