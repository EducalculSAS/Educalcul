import { describe, expect, it } from "vitest";
import { nextRepeat } from "@/components/useKeyRepeat";

describe("touche gardée appuyée", () => {
  it("attend, répète, puis efface mot par mot", () => {
    expect(nextRepeat(1, true)).toEqual({ wait: 500, word: false });
    expect(nextRepeat(5, true)).toEqual({ wait: 100, word: false });
    expect(nextRepeat(25, true).word).toBe(true);
    expect(nextRepeat(25, false).word).toBe(false);
  });
});
