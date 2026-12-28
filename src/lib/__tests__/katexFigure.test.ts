import { describe, expect, it } from "vitest";
import { renderLatexInHTML } from "@/lib/katexLoader";
import { findEduFigs } from "@/lib/figures/render";

describe("formules dans une légende de figure", () => {
  it("rend la légende sans abîmer la description de la figure", () => {
    const html = `<figure class="edu-fig" data-size="m" data-kind="fraction" data-edufig="{&quot;v&quot;:1,&quot;kind&quot;:&quot;fraction&quot;,&quot;parts&quot;:4,&quot;shaded&quot;:3,&quot;caption&quot;:&quot;Soit $\\\\frac{3}{4}$&quot;}"><figcaption>Soit $\\frac{3}{4}$</figcaption></figure>`;
    const out = renderLatexInHTML(html);
    expect(out).toContain('class="katex"');
    expect(findEduFigs(out)[0].fig.kind).toBe("fraction");
  });
});
