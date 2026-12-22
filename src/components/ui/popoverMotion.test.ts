import { describe, expect, it } from "vitest";
import { dropAt, film, simulate, springsAt } from "./popoverMotion";
import { nextRepeat } from "@/components/useKeyRepeat";

const button = { x: 260, y: -48, w: 40, h: 40 };
const panel = { w: 320, h: 380 };

describe("goutte de la cloche", () => {
  it("part du bouton et finit exactement sur le panneau", () => {
    expect(dropAt(springsAt(0), button, panel)).toEqual({ ...button, r: 20 });
    expect(dropAt(springsAt(1), button, panel)).toEqual({ x: 0, y: 0, w: 320, h: 380, r: 24 });
  });
  it("dépasse un peu le panneau puis revient, en moins de 1,3 s", () => {
    const frames = simulate(springsAt(0), true);
    const lowest = Math.max(...frames.map((s) => { const d = dropAt(s, button, panel); return d.y + d.h; }));
    expect(lowest).toBeGreaterThan(390);
    expect(lowest).toBeLessThan(480);
    const reel = film(frames, button, panel);
    expect(reel.duration).toBeLessThan(1300);
    expect(reel.corners.every((c) => c.length === frames.length)).toBe(true);
  });
  it("repart d'où elle en est quand on l'interrompt", () => {
    const half = simulate(springsAt(0), true)[12];
    expect(simulate(half, false)[0]).toEqual(half);
  });
});

describe("touche gardée appuyée", () => {
  it("attend, répète, puis efface mot par mot", () => {
    expect(nextRepeat(1, true)).toEqual({ wait: 500, word: false });
    expect(nextRepeat(5, true)).toEqual({ wait: 100, word: false });
    expect(nextRepeat(25, true).word).toBe(true);
    expect(nextRepeat(25, false).word).toBe(false);
  });
});
