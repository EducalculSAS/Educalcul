import { describe, expect, it } from "vitest";
import { renderContentText, renderLatexInHTML, renderUserText, styleNumbers } from "@/lib/katexLoader";
import { plainMath } from "@/lib/plainMath";

const num = (n: string) => `<span class="ef-num">${n}</span>`;

describe("chiffres à l'affichage", () => {
  it("style les nombres isolés, pas ceux collés à une lettre", () => {
    expect(styleNumbers("Il y a 1 000 élèves et 3,5 %")).toBe(`Il y a ${num("1 000")} élèves et ${num("3,5")} %`);
    expect(styleNumbers("5e, 3ème, CO2, x2")).toBe("5e, 3ème, CO2, x2");
  });
  it("laisse balises, code, SVG, entités et adresses", () => {
    const kept = '<h2 data-x="1 > 2"><code>12</code><svg><text>4</text></svg>&#39; https://a.fr/12</h2>';
    expect(styleNumbers(kept)).toBe(kept);
  });
  it("laisse les trous intacts : sinon le champ de saisie disparaît", () => {
    expect(renderLatexInHTML("3 + 5 = ⟦1⟧")).toBe(`${num("3")} + ${num("5")} = ⟦1⟧`);
  });
  it("ne touche ni les formules ni les messages des élèves", () => {
    expect(renderLatexInHTML("$12$")).not.toContain("ef-num");
    expect(renderUserText("J'ai 12 ans")).not.toContain("ef-num");
    expect(renderContentText("Les 12 travaux")).toContain(num("12"));
  });
  it("donne un texte sans $ aux endroits en texte seul", () => {
    expect(plainMath("Fonction $f$")).toBe("Fonction f");
  });
});
