import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath }));

import { PUBLIC_PAGES, revalidatePublicPages } from "@/lib/revalidatePublic";

describe("pages publiques : temps de calcul Vercel", () => {
  beforeEach(() => { revalidatePath.mockReset(); });

  it("revalidatePublicPages rafraîchit chaque page publique", () => {
    revalidatePublicPages();
    expect(revalidatePath.mock.calls.map((c) => c[0])).toEqual([...PUBLIC_PAGES]);
  });

  it("ne plante pas hors contexte de requête", () => {
    revalidatePath.mockImplementation(() => { throw new Error("Invariant: static generation store missing"); });
    expect(() => revalidatePublicPages()).not.toThrow();
  });

  it("chaque page publique garde une durée ISR longue (≥ 1 h) : une régénération coûte 1 à 3 s de CPU", () => {
    const files = ["src/app/page.tsx", "src/app/tarifs/page.tsx", "src/app/offres/page.tsx", "src/app/a-propos/page.tsx", "src/app/faq/page.tsx", "src/app/programmes/page.tsx",
      "src/app/methode-pedagogique/page.tsx", "src/app/calia-tuteur-ia-maths/page.tsx", "src/app/programmes/[niveau]/page.tsx"];
    for (const f of files) {
      const m = readFileSync(f, "utf8").match(/export const revalidate = (\d+)/);
      expect(m, f).not.toBeNull();
      expect(Number(m![1]), f).toBeGreaterThanOrEqual(3600);
    }
  });

  it("chaque route admin qui change ce qu'affichent ces pages les rafraîchit", () => {
    for (const f of ["reviews", "review-rating", "programmes", "pricing-config", "subscriptions", "feature-flags"]) {
      expect(readFileSync(`src/app/api/admin/${f}/route.ts`, "utf8"), f).toContain("revalidatePublicPages()");
    }
  });
});
