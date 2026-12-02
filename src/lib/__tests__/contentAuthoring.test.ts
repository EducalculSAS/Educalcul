import { describe, expect, it } from "vitest";
import { checkExercise, parseDelimited, parseQuickEntry, plainToHtml, htmlToPlain, type AuthoringBlock } from "@/lib/contentAuthoring";

describe("contentAuthoring", () => {
  it("convertit texte ↔ HTML sans perte de contenu", () => {
    expect(htmlToPlain(plainToHtml("Calcule 12 + 8"))).toContain("Calcule 12 + 8");
  });
  it("détecte le séparateur d'un tableur (point-virgule, virgule, tabulation)", () => {
    expect(parseDelimited("a;b;c\n1;2;3")).toEqual([["a", "b", "c"], ["1", "2", "3"]]);
    expect(parseDelimited("a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
    expect(parseDelimited("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("lit la saisie rapide : chaque ligne donne un bloc, avec un total cohérent", () => {
    const res = parseQuickEntry("# Partie 1\nCombien font 2 + 2 ? | 4\nCombien font 3 + 3 ? | 6");
    const blocks = res.groups.flatMap((g) => g.blocks);
    expect(blocks.length).toBe(res.total);
    expect(blocks.length).toBeGreaterThanOrEqual(2);
    expect(res.groups[0].title).toBe("Partie 1");
  });

  describe("vérificateur de formules (checkExercise)", () => {
    const block = (over: Partial<AuthoringBlock>): AuthoringBlock => ({ id: "b", type: "matching", title: "Relier", content: plainToHtml("Relie."), points: 1, ...over });
    const run = (b: AuthoringBlock) => checkExercise([{ id: "p", title: "Page", blocks: [b] }]);

    it("repère une formule dont l'accolade n'est pas refermée, y compris dans une paire à relier", () => {
      const issues = run(block({ pairs: [{ left: "$a^{-n}$", right: "$\\frac{1}{a^n$" }] }));
      expect(issues.some((i) => i.severity === "error" && /illisible/.test(i.message))).toBe(true);
    });
    it("repère la double barre oblique (\\\\frac), que KaTeX accepte sans erreur mais affiche cassée", () => {
      const issues = run(block({ pairs: [{ left: "$a^{-n}$", right: "$\\\\frac{1}{a^n}$" }] }));
      expect(issues.some((i) => /double barre oblique/.test(i.message))).toBe(true);
    });
    it("contrôle aussi les listes à ordonner et les réponses", () => {
      const issues = run(block({ type: "ordering", items: ["$\\\\times 2$"] }));
      expect(issues.some((i) => /double barre oblique/.test(i.message))).toBe(true);
    });
    it("laisse passer une formule correcte et un retour à la ligne de matrice", () => {
      const ok = run(block({ pairs: [{ left: "$a^{-n}$", right: "$\\frac{1}{a^n}$" }] }));
      expect(ok.filter((i) => /double barre|illisible/.test(i.message))).toEqual([]);
      const matrix = run(block({ pairs: [{ left: "$\\begin{matrix} a \\\\ b \\end{matrix}$", right: "x" }] }));
      expect(matrix.filter((i) => /double barre|illisible/.test(i.message))).toEqual([]);
    });
  });
});
