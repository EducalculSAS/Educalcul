import { describe, expect, it } from "vitest";
import { guessLanguage, summarizeError } from "./codeLanguages";

describe("summarizeError", () => {
  it("donne la ligne du programme de l'élève et le message exact", () => {
    const trace = 'PythonError: Traceback:\n  File "/lib/_base.py", line 523\n  File "<exec>", line 3\nNameError: name \'x\' is not defined';
    expect(summarizeError(trace)).toEqual({ line: 3, message: "Erreur ligne 3", detail: "NameError: name 'x' is not defined" });
    expect(summarizeError("line:2 Uncaught ReferenceError: x is not defined")).toEqual({ line: 2, message: "Erreur ligne 2", detail: "ReferenceError: x is not defined" });
    expect(summarizeError("TimeoutError: boucle sans fin ?").message).toBe("Erreur : boucle sans fin");
  });
});

describe("guessLanguage", () => {
  it("reconnaît Scratch et le pseudo-code à la réponse attendue", () => {
    expect(guessLanguage("Dessine un carré.", "Répéter 4 fois: avancer de 50")).toBe("scratch");
    expect(guessLanguage("Écris un algorithme.", "Si n > 0 alors afficher n")).toBe("algo");
    expect(guessLanguage("Écris un programme Python.", "afficher")).toBe("python");
    expect(guessLanguage("Écris une boucle.", "1, 2, 3")).toBe("python");
  });
});
