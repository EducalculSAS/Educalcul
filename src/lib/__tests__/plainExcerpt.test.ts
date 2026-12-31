import { describe, expect, it } from "vitest";
import { plainExcerpt } from "@/lib/plainExcerpt";

describe("plainExcerpt", () => {
  it("décode les entités et garde les formules entières", () => {
    const long = `<p>La définition d&#39;une fraction ${"x ".repeat(80)}$1 \\leq a$</p>`;
    expect(plainExcerpt(long)).toContain("d'une fraction");
    expect(plainExcerpt(long)).toMatch(/\$1 \\leq a\$$/);
  });
});
