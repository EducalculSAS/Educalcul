import { describe, expect, it } from "vitest";
import type { Block } from "@/components/admin/ExerciseBuilder";
import { gradeBlock } from "@/lib/structuredGrading";

describe("vrai / faux", () => {
  const block = (correctAnswer: string) => ({ id: "b", type: "true_false", correctAnswer }) as unknown as Block;
  it("accepte « true » enregistré quand l'élève clique « Vrai »", () => {
    expect(gradeBlock(block("true"), "Vrai", 2)).toMatchObject({ is_correct: true, reveal: { correctAnswer: "Vrai" } });
    expect(gradeBlock(block("false"), "Vrai", 2).is_correct).toBe(false);
    expect(gradeBlock(block("Faux"), "Faux", 2).is_correct).toBe(true);
  });
});
