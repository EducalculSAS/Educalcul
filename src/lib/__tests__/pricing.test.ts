import { describe, expect, it } from "vitest";
import { normalizePricingConfig, DEFAULT_PRICING_CONFIG } from "@/lib/pricingConfig";

describe("normalizePricingConfig : jamais de confiance dans une config brute", () => {
  it("valeurs par défaut sur n'importe quelle entrée invalide", () => {
    for (const bad of [null, undefined, 42, "x", [], { visibility: "oups", periods: 3 }]) {
      const c = normalizePricingConfig(bad);
      expect(c.periods.length).toBeGreaterThan(0);
      expect(c.visibility).toEqual(DEFAULT_PRICING_CONFIG.visibility);
    }
  });
  it("nettoie les libellés de période", () => {
    const c = normalizePricingConfig({ periods: [{ id: "month", label: "  Au mois  " }] });
    expect(c.periods).toEqual([{ id: "month", label: "Au mois", months: 1 }]);
  });
});
