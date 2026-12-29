import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderLatexInHTML } from "./katexLoader";

describe("code dans les énoncés", () => {
  it("rend un bloc ``` avec ses lignes, sans toucher aux $ ni aux balises", () => {
    const html = renderLatexInHTML("<p>Voici :<br>```python<br>if a < 2:<br>    print('$')<br>```</p>");
    expect(html).toContain('<pre class="edu-code">');
    expect(html).toContain("if a &lt; 2:\n    print('$')");
    expect(html).not.toContain("```");
  });
  it("rend le code en ligne", () => {
    expect(renderLatexInHTML("La fonction `range(4)`")).toContain('<code class="edu-code-inline">range(4)</code>');
  });
  it("n'ajoute pas d'accents graves autour des <code> d'un cours", () => {
    expect(readFileSync("src/app/globals.css", "utf8")).toMatch(/\.prose code::before, \.prose code::after[^{]*\{ content: none !important; \}/);
  });
});
