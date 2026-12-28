import { describe, expect, it } from "vitest";
import { tryDeterministicMathCheck } from "@/lib/mathAnswerCheck";

describe("réponses en un mot, corrigées sans IA", () => {
  it("compare oui/non et vrai/faux sans tenir compte des majuscules ni du point", () => {
    expect(tryDeterministicMathCheck("oui", "Oui.")).toMatchObject({ decided: true, isCorrect: true });
    expect(tryDeterministicMathCheck("non", " oui")).toMatchObject({ decided: true, isCorrect: false });
  });
  it("laisse une phrase au correcteur suivant", () => {
    expect(tryDeterministicMathCheck("oui", "oui car ABC est rectangle").decided).toBe(false);
  });
});
