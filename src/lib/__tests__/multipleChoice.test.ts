import { describe, expect, it } from "vitest";
import { answerForType, answerWithout, sameSelection } from "@/lib/multipleChoice";

describe("choix multiples", () => {
  it("tout ou rien, sans tenir compte de l'ordre", () => {
    expect(sameSelection(["a", "b"], ["b", "a"])).toBe(true);
    expect(sameSelection(["a", "b"], ["a"])).toBe(false);
    expect(sameSelection(["a", "b"], ["a", "b", "c"])).toBe(false);
    expect(sameSelection(["a", "b"], ["a", "a"])).toBe(false);
    expect(sameSelection([], [])).toBe(false);
  });

  it("l'éditeur garde les bonnes réponses sans les abîmer", () => {
    expect(answerForType("single_choice", "multiple_choice", "a")).toEqual(["a"]);
    expect(answerForType("multiple_choice", "single_choice", ["a", "b"])).toBe("a");
    expect(answerForType("true_false", "multiple_choice", "Vrai")).toEqual([]);
    expect(answerWithout(["a", "b"], "a")).toEqual(["b"]);
    expect(answerWithout("a", "a")).toBe("");
  });
});
