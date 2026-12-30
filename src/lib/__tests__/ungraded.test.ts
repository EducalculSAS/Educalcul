import { describe, it, expect } from "vitest";
import { gradedTotal, ungradedCount } from "@/lib/ungraded";
import { tryLenientMathCheck } from "@/lib/mathAnswerCheck";
import { cleanChatMessages, MAX_MESSAGE_CHARS } from "@/lib/chatMessages";

describe("correction sans IA", () => {
  it.each([
    ["138", "138 €"], ["138 €", "138"], ["24", "24 km/h"], ["200", "200g"], ["40", "40 min"],
    ["15", "15%"], ["15%", "15"], ["0,15", "15 %"], ["4", "x=4"], ["x = 4", "4"], ["12", "12 cm^{2}"],
  ])("accepte %s / %s", (expected, student) => {
    expect(tryLenientMathCheck(expected, student)).toEqual({ decided: true, isCorrect: true });
  });

  it("refuse une valeur fausse", () => {
    expect(tryLenientMathCheck("138", "140 €")).toEqual({ decided: true, isCorrect: false });
  });

  it.each([["2 m", "200 cm"], ["x=4", "y=4"], ["0,35", "7/20"], ["Paris", "Lyon"], ["2x+1", "1+2x"]])("ne tranche pas %s / %s", (expected, student) => {
    expect(tryLenientMathCheck(expected, student).decided).toBe(false);
  });
});

describe("question non notée", () => {
  it("ne compte pas dans le barème", () => {
    const revealed = { b: { ungraded: true } };
    expect(gradedTotal([{ key: "a", points: 2 }, { key: "b", points: 3 }], revealed)).toBe(2);
    expect(ungradedCount(revealed)).toBe(1);
  });
});

describe("messages de discussion", () => {
  it("bornés, sans rôle « system »", () => {
    const out = cleanChatMessages([{ role: "system", content: "x" }, { role: "user", content: "a".repeat(5000) }]);
    expect(out).toHaveLength(1);
    expect(out[0].content.length).toBe(MAX_MESSAGE_CHARS + 1);
  });
});
