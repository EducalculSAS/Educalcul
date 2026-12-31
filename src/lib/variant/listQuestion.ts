/** Associations « calcul → résultat », mises en ordre de nombres, classement par rapport à un seuil. */
import { evalSteps, parseExpr, sameScale, sameShape, type Expr } from "./expr";
import { rewrite, type Mapping } from "./literals";
import { cmp, eq, sub, ZERO, type Rat } from "./rational";
import { latex, displayed } from "./computation";
import { numbered, plain, rewriteHtml } from "./text";
import { stemOf, type Question, type Recognized } from "./types";
import { parseValue } from "./value";

interface Item { raw: string; expr: Expr; value: Rat; unit: string }

/** Un élément de liste qui vaut un nombre : « $3 \times 9$ », « 27 », « 4,5 cm ». */
function item(raw: string): Item | null {
  const value = parseValue(raw);
  const expr = parseExpr(value ? String(raw).replace(/\$/g, "").replace(/^\s*[a-z]\s*=/i, "").replace(new RegExp(`\\s*(?:\\\\%|€|${value.unit || "(?!)"})\\s*$`), "").trim() : plain(raw).replace(/^\$|\$$/g, "").trim());
  if (!expr) return null;
  try {
    return { raw, expr, value: value?.value ?? (evalSteps(expr).at(-1) as Rat), unit: value?.unit ?? "" };
  } catch {
    return null;
  }
}

/** La valeur d'un élément avec les nouveaux nombres, si son calcul garde la même allure. */
function moved(it: Item, map: Mapping): Rat | null {
  const [before, after] = [evalSteps(it.expr), evalSteps(it.expr, map)];
  return sameShape(before, after) && sameScale(before.at(-1) as Rat, after.at(-1) as Rat) ? (after.at(-1) as Rat) : null;
}
const kept = (items: Item[]) => items.flatMap((i) => i.expr.exponents);
const literals = (items: Item[]) => items.flatMap((i) => i.expr.literals);
const shown = (it: Item, map: Mapping, value: Rat) => {
  const written = displayed(rewrite(it.expr.source, map, it.expr.literals));
  return it.expr.node.k === "num" || written === latex(value) ? `$${latex(value)}$` : `$${written} = ${latex(value)}$`;
};
const distinct = (values: Rat[]) => values.every((v, i) => values.findIndex((w) => eq(v, w)) === i);

export function matchingQuestion(q: Question): Recognized | null {
  const stem = plain(q[stemOf(q)]);
  if (/\d|ordre de grandeur|reste|arrondi|environ|chiffre|approch/i.test(stem) || !/relie|associe/i.test(stem)) return null;
  const pairs = (q.pairs ?? []).map((p) => ({ left: item(p.left), right: item(p.right) }));
  if (pairs.length < 2 || pairs.some((p) => !p.left || !p.right)) return null;
  const list = pairs as { left: Item; right: Item }[];
  // D'un côté un calcul, de l'autre un nombre, toujours dans le même sens, et les deux valent pareil.
  const side = list[0].left.expr.node.k !== "num" ? "left" : "right";
  const other = side === "left" ? "right" : "left";
  if (!list.every((p) => p[side].expr.node.k !== "num" && !!parseValue(p[other].raw) && eq(p[side].value, p[other].value))) return null;
  const calculations = list.map((p) => p[side]);
  return {
    literals: literals(calculations),
    keep: kept(calculations),
    make: (map) => {
      const values = calculations.map((c) => moved(c, map));
      if (values.some((v) => !v) || !distinct(values as Rat[])) return null;
      const next = list.map((p, i) => ({ [side]: rewriteHtml(p[side].raw, map), [other]: parseValue(p[other].raw)!.write(values[i]!) }) as { left: string; right: string });
      if (next.some((p) => p.left === null || p.right === null) || new Set(next.map((p) => p.left)).size !== next.length) return null;
      return { ...q, pairs: next, explanation: `<p>${calculations.map((c, i) => shown(c, map, values[i]!)).join(" ; ")}.</p>` };
    },
  };
}

export function orderingQuestion(q: Question): Recognized | null {
  const stem = plain(q[stemOf(q)]);
  const rising = /croissant|plus petite? (?:au|à la) plus grande?/i.test(stem);
  const falling = /décroissant|plus grande? (?:au|à la) plus petite?/i.test(stem);
  if (/\d/.test(stem) || rising === falling) return null;
  const items = (q.items ?? []).map(item);
  if (items.length < 2 || items.some((i) => !i)) return null;
  const list = items as Item[];
  const way = falling ? -1 : 1;
  if (new Set(list.map((i) => i.unit)).size > 1 || !list.every((it, i) => i === 0 || cmp(it.value, list[i - 1].value) === way)) return null;
  return {
    literals: literals(list),
    keep: kept(list),
    make: (map) => {
      const next = list.map((it) => {
        const value = moved(it, map);
        return value && { raw: it.expr.node.k === "num" ? parseValue(it.raw)?.write(value) ?? null : rewriteHtml(it.raw, map), value, it };
      });
      if (next.some((n) => !n || n.raw === null) || !distinct(next.map((n) => n!.value))) return null;
      const sorted = (next as { raw: string; value: Rat; it: Item }[]).sort((a, b) => cmp(a.value, b.value) * way);
      if (new Set(sorted.map((s) => s.raw)).size !== sorted.length) return null;
      return { ...q, items: sorted.map((s) => s.raw), explanation: `<p>$${sorted.map((s) => latex(s.value)).join(falling ? " \\gt " : " \\lt ")}$.</p>` };
    },
  };
}

const BOUND = /^(plus petite? que|inférieure? à|plus grande? que|supérieure? à|égale? à) (.+)$/i;

export function thresholdQuestion(q: Question): Recognized | null {
  const bounds = new Map((q.categories ?? []).map((c) => {
    const m = BOUND.exec(plain(c));
    const value = m && parseValue(m[2]);
    return [c, value ? { way: /petit|inférieur/i.test(m![1]) ? -1 : /égal/i.test(m![1]) ? 0 : 1, value: value.value } : null];
  }));
  if (!bounds.size || [...bounds.values()].some((b) => !b) || /\d/.test(plain(q[stemOf(q)]))) return null;
  const items = (q.categoryItems ?? []).map((i) => ({ it: item(i.text), category: i.category }));
  const fits = (value: Rat, category: string) => {
    const bound = bounds.get(category);
    return !!bound && cmp(sub(value, bound.value), ZERO) === bound.way;
  };
  if (!items.length || !items.every((i) => i.it && i.it.expr.node.k !== "num" && fits(i.it.value, i.category))) return null;
  const list = items as { it: Item; category: string }[];
  const limits = [...bounds.keys()].flatMap((c) => numbered(c)?.maths ?? []).flatMap((m) => parseExpr(m)?.literals ?? []);
  return {
    literals: literals(list.map((l) => l.it)),
    keep: [...kept(list.map((l) => l.it)), ...limits],
    make: (map) => {
      const values = list.map((l) => moved(l.it, map));
      if (!values.every((v, i) => v && fits(v, list[i].category))) return null;
      const next = list.map((l) => ({ text: rewriteHtml(l.it.raw, map), category: l.category }));
      if (new Set(next.map((n) => n.text)).size !== next.length) return null;
      return { ...q, categoryItems: next, explanation: `<p>${list.map((l, i) => shown(l.it, map, values[i]!)).join(" ; ")}.</p>` };
    },
  };
}
