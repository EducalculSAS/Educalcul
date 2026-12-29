import { describe, expect, it } from "vitest";
import { normalizeEduFig } from "@/lib/figures/normalize";
import { renderEduFig } from "@/lib/figures/render";

describe("prisme à base triangulaire", () => {
  it("écrit ses trois mesures, comme les autres solides", () => {
    const { fig } = normalizeEduFig({ kind: "solid", shape: "prism", dims: { a: 4, h: 3, b: 5 } });
    const { svg } = renderEduFig(fig!);
    for (const label of ["4 cm", "h = 3 cm", "5 cm"]) expect(svg.replace(/<\/?tspan[^>]*>/g, "")).toContain(label);
  });
});
