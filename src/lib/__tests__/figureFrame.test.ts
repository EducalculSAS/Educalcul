import { expect, it } from "vitest";
import { renderEduFig } from "@/lib/figures/render";
import { textSize } from "@/lib/figures/svg";
import { EDUFIG_PRESETS } from "@/lib/figures/presets";
import type { EduFig } from "@/lib/figures/types";

/** Textes qui sortent du cadre blanc de la figure. */
function cutTexts(fig: EduFig): string[] {
  const { svg } = renderEduFig(fig);
  const [x, y, w, h] = svg.match(/viewBox="([^"]*)"/)![1].split(" ").map(Number);
  return [...svg.matchAll(/<text x="([^"]*)" y="([^"]*)"[^>]*font-size="([^"]*)"[^>]*text-anchor="(\w+)"[^>]*>([^<]*)</g)]
    .filter(([, tx, ty, size, anchor, t]) => {
      const { w: tw } = textSize(t.replace(/&\w+;/g, "&"), Number(size));
      const left = Number(tx) - (anchor === "end" ? tw : anchor === "middle" ? tw / 2 : 0);
      return left < x || left + tw > x + w || Number(ty) < y || Number(ty) > y + h;
    })
    .map((m) => m[5]);
}

const LONG = "événement impossible";
const cases: EduFig[] = [
  { v: 1, kind: "numberline", min: 0, max: 1, step: 0.25, points: [{ name: LONG, value: 0 }, { name: LONG, value: 1 }] },
  { v: 1, kind: "pie", items: [{ label: "Transports en commun de la ville", value: 5 }, { label: "Voiture personnelle du foyer", value: 4 }] },
  { v: 1, kind: "tree", branches: [{ label: "Boule rouge", p: "1/2", children: [{ label: "Boule rouge foncé", p: "1/2" }] }] },
  { v: 1, kind: "bar", categories: ["Prix initial avant la remise", "Prix"], values: [3, 5], yLabel: "Nombre d'élèves" },
];

it("aucun texte ne sort du cadre, même très long", () => {
  for (const fig of cases) expect(cutTexts(fig), fig.kind).toEqual([]);
});

it("aucun texte ne sort du cadre dans les modèles de l'atelier", () => {
  for (const p of EDUFIG_PRESETS) {
    const values = Object.fromEntries(p.params.map((x) => [x.key, x.default]));
    for (const size of ["s", "m", "l"] as const) expect(cutTexts({ ...p.build(values), size }), p.id).toEqual([]);
  }
});

it("les graduations serrées ne s'écrivent pas l'une sur l'autre", () => {
  const { svg } = renderEduFig({ v: 1, kind: "numberline", min: 0, max: 100, step: 1 });
  expect((svg.match(/<text/g) ?? []).length).toBeLessThan(25);
});
