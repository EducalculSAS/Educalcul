import { describe, expect, it } from "vitest";
import { mathToReadableText } from "@/lib/ai/structuredMath";

describe("mathToReadableText", () => {
  it("garde une réponse lisible : racines, ≈, virgule décimale et degrés", () => {
    expect(mathToReadableText("BC = \\sqrt{74} \\approx 8{,}6")).toBe("BC = √74 ≈ 8,6");
    expect(mathToReadableText("\\frac{2{,}4\\times 5}{6}")).toBe("2,4 x 5/6");
    expect(mathToReadableText("30^{\\circ}")).toBe("30°");
  });
});
