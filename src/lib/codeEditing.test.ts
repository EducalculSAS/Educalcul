import { describe, expect, it } from "vitest";
import { applyCodeKey, highlightCode, isCodeQuestion, previousWordStart, shiftLines } from "./codeEditing";

const at = (value: string) => ({ value, start: value.length, end: value.length });

describe("applyCodeKey", () => {
  it("indente après deux-points et garde le niveau", () => {
    expect(applyCodeKey(at("for i in range(3):"), "Enter")!.value).toBe("for i in range(3):\n    ");
    expect(applyCodeKey(at("    x = 1"), "Enter")!.value).toBe("    x = 1\n    ");
  });
  it("recule après return", () => {
    expect(applyCodeKey(at("def f():\n    return 1"), "Enter")!.value).toBe("def f():\n    return 1\n");
  });
  it("efface un cran d'indentation", () => {
    expect(applyCodeKey(at("        "), "Backspace")!.value).toBe("    ");
    expect(applyCodeKey(at("ab"), "Backspace")).toBeNull();
  });
  it("ferme les parenthèses et les franchit", () => {
    const open = applyCodeKey(at("print"), "(")!;
    expect(open).toEqual({ value: "print()", start: 6, end: 6 });
    expect(applyCodeKey(open, ")")).toEqual({ value: "print()", start: 7, end: 7 });
  });
  it("décale plusieurs lignes dans les deux sens", () => {
    const moved = shiftLines({ value: "a\nb", start: 0, end: 3 }, false);
    expect(moved.value).toBe("    a\n    b");
    expect(shiftLines(moved, true).value).toBe("a\nb");
  });
});

describe("isCodeQuestion", () => {
  it("reconnaît une demande de code", () => {
    expect(isCodeQuestion("Écris un programme Python qui affiche 3.")).toBe(true);
    expect(isCodeQuestion("Quelle instruction Python ajoute 1 à y ?", "z = y + 1")).toBe(true);
    expect(isCodeQuestion("Écris une boucle qui multiplie par $3$ chaque élément de la liste.")).toBe(true);
    expect(isCodeQuestion("Écris un script pour dessiner un triangle.")).toBe(true);
  });
  it("laisse le clavier maths aux autres questions", () => {
    expect(isCodeQuestion("Résous $2x = 4$.", "x = 2")).toBe(false);
    expect(isCodeQuestion("Écris ce programme de calcul sous forme de flèches.", "x → × 4")).toBe(false);
  });
});

describe("highlightCode", () => {
  it("échappe le HTML", () => {
    expect(highlightCode('if a < 2: print("<b>")')).not.toContain("<b>");
  });
});

describe("previousWordStart", () => {
  it("recule d'un mot, avec ses espaces", () => {
    expect(previousWordStart("un élève sérieux", 16)).toBe(9);
    expect(previousWordStart("un élève  ", 10)).toBe(3);
    expect(previousWordStart("x += 12", 5)).toBe(2);
    expect(previousWordStart("a\n", 2)).toBe(1);
    expect(previousWordStart("", 0)).toBe(0);
  });
});
