import { describe, expect, it } from "vitest";
import { judgeRun } from "./judgeCode";

// Faux Python : « print X » affiche X, « random » change à chaque fois, le reste est une erreur de syntaxe.
let n = 0;
const run = async (code: string) => {
  if (code === "random") return { text: String(n++), failed: false, inputs: [] };
  if (code === "x = 1") return { text: "", failed: false, inputs: [] };
  return code.startsWith("print ")
    ? { text: code.slice(6), failed: false, inputs: [] }
    : { text: "SyntaxError", failed: true, inputs: [] };
};
const judge = async (expected: string, code: string) => judgeRun(expected, code, await run(code), run);

describe("judgeRun", () => {
  it("compare les affichages", async () => {
    expect(await judge("print 5", "print 5 ")).toBe(true);
    expect(await judge("print 5", "print 6")).toBe(false);
    expect(await judge("print 5", "oups")).toBe(false);
  });
  it("accepte une réponse attendue écrite comme un résultat", async () => {
    expect(await judge("0, 1, 2", "print 0 1 2")).toBe(true);
  });
  it("laisse la main quand l'affichage ne prouve rien", async () => {
    expect(await judge("x = 1", "x = 1")).toBeNull();
    expect(await judge("random", "print 3")).toBeNull();
    // Réponse attendue en pseudo-code : un programme qui plante n'est pas déclaré faux d'office.
    expect(await judge("Répéter 6 fois", "oups")).toBeNull();
  });
});
