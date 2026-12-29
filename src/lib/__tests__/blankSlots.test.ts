import { describe, expect, it } from "vitest";
import { tokenizeSlots } from "@/lib/blankSlots";

describe("tokenizeSlots", () => {
  it("numérote les « [...] » dans l'ordre et garde les {{n}}", () => {
    expect(tokenizeSlots("<p>[...] puis [...]</p>")).toBe("<p>⟦1⟧ puis ⟦2⟧</p>");
    expect(tokenizeSlots("{{2}} et {{1}}")).toBe("⟦2⟧ et ⟦1⟧");
  });

  it("ne touche ni les formules ni le code", () => {
    const kept = "$[...]$ $$[...]$$ ```python\nt = [...]\n``` `[...]`";
    expect(tokenizeSlots(`${kept} [...]`)).toBe(`${kept} ⟦1⟧`);
  });
});
