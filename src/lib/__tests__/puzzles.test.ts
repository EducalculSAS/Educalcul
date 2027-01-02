import { describe, expect, it } from "vitest";
import { applyHint } from "@/lib/minigames/puzzles/hint";
import { bandOf, checkPuzzle, dailyPuzzle, normalizeSettings, PUZZLE_KEYS } from "@/lib/minigames/puzzles";
import { checkFil, generateFil } from "@/lib/minigames/puzzles/fil";
import { checkParcelles, generateParcelles } from "@/lib/minigames/puzzles/parcelles";
import { checkTemples, generateTemples } from "@/lib/minigames/puzzles/temples";
import { label } from "@/lib/minigames/puzzles/labels";
import { seededRand } from "@/lib/minigames/puzzles/random";

const seeds = Array.from({ length: 40 }, (_, i) => `graine-${i}`);
const bands = ["primaire", "college", "lycee"] as const;

describe("jeux de grille", () => {
  it("chaque grille fabriquée a une solution acceptée", () => {
    for (const seed of seeds) for (const band of bands) for (const size of [3, 4, 5, 6, 7, 8]) {
      const fil = generateFil(Math.max(4, Math.min(size, 7)), band, seededRand(seed));
      expect(checkFil(fil.puzzle, fil.solution)).toBe(true);
      const temples = generateTemples(Math.min(size, 7), band, seededRand(seed));
      expect(checkTemples(temples.puzzle, temples.solution)).toBe(true);
      const parcelles = generateParcelles(Math.max(4, size), band, seededRand(seed));
      expect(checkParcelles(parcelles.puzzle, parcelles.solution)).toBe(true);
    }
  });

  it("refuse une réponse incomplète ou fausse", () => {
    const { puzzle, solution } = generateFil(5, "college", seededRand("a"));
    expect(checkFil(puzzle, solution.slice(1))).toBe(false);
    expect(checkFil(puzzle, [...solution].reverse())).toBe(false);
    const temples = generateTemples(4, "college", seededRand("a"));
    expect(checkTemples(temples.puzzle, temples.solution.map(() => 1))).toBe(false);
    const parcelles = generateParcelles(5, "college", seededRand("a"));
    expect(checkParcelles(parcelles.puzzle, [{ r: 0, c: 0, w: 5, h: 5 }])).toBe(false);
    expect(checkPuzzle("fil", puzzle, "triche")).toBe(false);
  });

  it("les calculs écrits valent bien leur nombre", () => {
    const rand = seededRand("calculs");
    for (let v = 1; v <= 64; v++) for (const band of bands) for (let i = 0; i < 20; i++) {
      const text = label(v, band, rand)
        .replace(/\|−(\d+)\|/, "$1").replace(/√(\d+)/, "Math.sqrt($1)")
        .replace(/(\d)²/, "$1**2").replace(/(\d)³/, "$1**3").replace(/(\d)⁵/, "$1**5")
        .replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
      expect(Function(`return ${text}`)()).toBe(v);
    }
  });

  it("même grille pour tous le même jour, autre grille après « changer »", () => {
    const setting = normalizeSettings(null).temples;
    const grid = () => dailyPuzzle("temples", "2027-01-02", "college", setting);
    expect(grid()).toEqual(grid());
    expect(dailyPuzzle("temples", "2027-01-02", "college", { ...setting, salt: 1 })).not.toEqual(grid());
  });

  it("les indices, même après des erreurs, mènent à une grille juste", () => {
    for (const game of PUZZLE_KEYS) {
      const { puzzle, solution } = dailyPuzzle(game, "2027-01-02", "college", normalizeSettings(null)[game]);
      let answer: unknown = game === "fil" ? [(solution as number[])[0], 999] : game === "temples" ? (solution as number[]).map(() => 1) : [{ r: 0, c: 0, w: 2, h: 2 }];
      for (let i = 0; i < 100 && !checkPuzzle(game, puzzle, answer); i++) answer = applyHint(game, solution, answer)!.answer;
      expect(checkPuzzle(game, puzzle, answer)).toBe(true);
    }
    expect(applyHint("fil", undefined, [])).toBeNull();
  });

  it("le cycle suit la classe", () => {
    expect([bandOf("cp"), bandOf("cm2"), bandOf("6eme"), bandOf("3eme"), bandOf("2nde"), bandOf("1ere-generale"), bandOf(null)])
      .toEqual(["primaire", "primaire", "college", "college", "lycee", "lycee", "college"]);
  });
});
