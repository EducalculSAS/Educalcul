import { describe, expect, it } from "vitest";
import katex from "katex";
import { KIND_IDS, kindOf, makeQuestion } from "./kinds";
import { splitFormulas, toTex } from "./tex";
import { flashRound } from "./flash";

const formulas = (s: string) => splitFormulas(s).filter((_, i) => i % 2);

describe("LaTeX du calcul mental", () => {
  it("écrit puissances, fractions, racines et mots", () => {
    expect(toTex("(−4)² ÷ √81")).toBe("(-4)^{2} \\div  \\sqrt{81}");
    expect(toTex("3/4 de 20")).toBe("\\dfrac{3}{4} \\text{ de } 20");
    expect(toTex("1 000,5")).toBe("1\\,000{,}5");
  });
  it("ne prend en formule ni les mots ni les parenthèses de français", () => {
    expect(formulas("On ajoute 2 zéro(s) : 500.")).toEqual(["2", "500"]);
    expect(formulas("Il y a le double à trouver.")).toEqual([]);
    expect(formulas("Même résultat : x = 3 × 4 = 12.")).toEqual(["x = 3 × 4 = 12"]);
    expect(splitFormulas("La moitié de 12, c'est 6.").join("")).toBe("La moitié de 12, c'est 6.");
  });
  it("propose quatre réponses distinctes dont la bonne", () => {
    for (let turn = 0; turn < 60; turn++) {
      const { question, choices } = flashRound(turn, new Set());
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(question.value);
    }
  });
  it("rend sans erreur toutes les questions, réponses et explications", () => {
    const render = (s: string) => katex.renderToString(toTex(s), { throwOnError: true, strict: "error" });
    const sentence = (s: string) => splitFormulas(s).filter((_, i) => i % 2).forEach(render);
    for (const kind of KIND_IDS) {
      const [min, max] = kindOf(kind).range;
      for (let i = 0; i < 40; i++) {
        const q = makeQuestion({ kind, min, max }, 3);
        render(q.prompt);
        render(q.solution);
        sentence(q.explanation);
        sentence(kindOf(kind).label(min, max));
      }
    }
  });
});
