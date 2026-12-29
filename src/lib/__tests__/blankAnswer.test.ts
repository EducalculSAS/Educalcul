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
