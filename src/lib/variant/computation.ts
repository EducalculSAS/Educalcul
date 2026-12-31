/** Un calcul reconnu dans un énoncé : ses nombres, et sa réponse recalculée avec d'autres. */
import { evalSteps, parseExpr, type Expr } from "./expr";
import { literalsOf, rewrite, writeNumber, keyOf, type Literal, type Mapping } from "./literals";
import { add, div, neg, rat, sub, mul, eq, ZERO, ONE, type Rat } from "./rational";
import { paragraph } from "./text";

export interface Computation {
  literals: Literal[];
  /** Nombres qui ne changent pas (exposants). */
  keep: Literal[];
  /** Le calcul demandé, réécrit avec les nouveaux nombres, quand il n'y en a qu'un. */
  written?: (map: Mapping) => string;
  /** Étapes du calcul, la dernière est la réponse. */
  steps: (map: Mapping) => Rat[];
  explain: (map: Mapping, asFraction?: boolean) => string | null;
}

export const answerOf = (c: Computation, map: Mapping) => c.steps(map).at(-1) as Rat;

/** Écriture d'un résultat dans une formule : entier, décimal, sinon (ou sur demande) fraction. */
export function latex(value: Rat, asFraction = false): string {
  const positive = value.n < BigInt(0) ? neg(value) : value;
  const written = asFraction && positive.d !== BigInt(1) ? null : writeNumber(positive, { inMath: true });
  const body = written ?? `\\dfrac{${positive.n}}{${positive.d}}`;
  return `${value.n < BigInt(0) ? "-" : ""}${body}`;
}

export const displayed = (source: string) => source.replace(/(?<=\d)[ \u00a0\u202f](?=\d{3})/g, "\\,").replace(/ x /g, " \\times ").replace(/×|\*/g, "\\times ").replace(/÷| : /g, " \\div ");

export const fromExpr = (expr: Expr, literals: Literal[] = expr.literals): Computation => ({
  literals,
  keep: expr.exponents,
  written: (map) => displayed(rewrite(expr.source, map, expr.literals)),
  steps: (map) => evalSteps(expr, map),
  explain: (map, asFraction) => paragraph(`${displayed(rewrite(expr.source, map, expr.literals))} = ${latex(evalSteps(expr, map).at(-1) as Rat, asFraction)}`),
});

/** Équation du premier degré « gauche = droite » d'inconnue `name`, résolue exactement. */
export function fromEquation(source: string, name: string): Computation | null {
  const sides = source.split("=");
  if (sides.length !== 2) return null;
  const [left, right] = sides.map((s) => parseExpr(s.trim(), name));
  if (!left || !right) return null;
  const solve = (map: Mapping): Rat => {
    const [f0, f1, f2] = [BigInt(0), BigInt(1), BigInt(2)].map((x) => sub(evalSteps(left, map, rat(x)).at(-1) as Rat, evalSteps(right, map, rat(x)).at(-1) as Rat));
    const slope = sub(f1, f0);
    if (eq(slope, ZERO) || !eq(sub(f2, f1), slope) || !eq(sub(evalSteps(left, map, neg(ONE)).at(-1) as Rat, evalSteps(right, map, neg(ONE)).at(-1) as Rat), add(f0, mul(slope, neg(ONE))))) {
      throw new Error("pas du premier degré");
    }
    return div(neg(f0), slope);
  };
  return {
    literals: [...left.literals, ...right.literals],
    keep: [...left.exponents, ...right.exponents],
    steps: (map) => [solve(map)],
    explain: (map) => `<p>La solution de $${displayed(rewrite(source, map))}$ est $${name} = ${latex(solve(map))}$.</p>`,
  };
}

/** « f(x) = … » ou « x = … » : évaluation d'une expression en une valeur. */
export function fromSubstitution(body: string, name: string, at: string, shown: string): Computation | null {
  const expr = parseExpr(body, name);
  const value = parseExpr(at);
  if (!expr || !value) return null;
  const x = (map: Mapping) => evalSteps(value, map).at(-1) as Rat;
  return {
    literals: [...expr.literals, ...value.literals],
    keep: expr.exponents,
    steps: (map) => evalSteps(expr, map, x(map)),
    explain: (map) => paragraph(`${rewrite(shown, map)} = ${latex(evalSteps(expr, map, x(map)).at(-1) as Rat)}`),
  };
}

/** « 28 élèves et 42 élèves… les 70 élèves » : un total donné par l'énoncé ne peut pas changer seul. */
function isTotal(total: Literal, numbers: Literal[]) {
  const others = numbers.filter((n) => n !== total).map((n) => n.value);
  if (others.length < 2) return false;
  const reaches = (sum: Rat, from: number, terms: number): boolean =>
    (terms > 1 && eq(sum, total.value)) || others.some((v, i) => i >= from && reaches(add(sum, v), i + 1, terms + 1));
  return reaches(ZERO, 0, 0) || others.some((a, i) => others.some((b, j) => j > i && eq(mul(a, b), total.value)));
}

/**
 * Problème rédigé : accepté seulement si l'explication est une suite d'égalités dont chaque terme est un nombre de
 * l'énoncé ou un résultat précédent, qui les utilise tous et finit sur la réponse.
 */
export function fromChain(numbers: Literal[], explanation: string): Computation | null {
  const known = new Set(numbers.map((l) => keyOf(l.value)));
  if (numbers.length < 2 || known.size !== numbers.length || numbers.some((n) => isTotal(n, numbers))) return null;
  const segments = [...explanation.matchAll(/\$([^$]+)\$|\d[\d  ]*(?:,\d+)?(?:\s*(?:[+×÷]| - | − | x | : )\s*\d[\d  ]*(?:,\d+)?)+\s*=\s*\d[\d  ]*(?:,\d+)?/g)].map((m) => m[1] ?? m[0]);
  // Aucun nombre ailleurs que dans les égalités.
  const rest = segments.reduce((text, s) => text.replace(s, ""), explanation.replace(/<[^>]*>|&#?\w+;/g, " "));
  if (!segments.length || literalsOf(rest).length) return null;
  const steps: { expr: Expr; result: Expr }[] = [];
  const results = new Set<string>();
  const used = new Set<string>();
  for (const segment of segments) {
    const parts = segment.replace(/\\text\{[^}]*\}|€|\\%/g, "").replace(/[.\s]+$/, "").split("=");
    if (parts.length !== 2) return null;
    const [expr, result] = parts.map((p) => parseExpr(p.trim()));
    if (!expr || !result || expr.node.k !== "bin" || result.node.k !== "num" || expr.exponents.length) return null;
    for (const l of expr.literals) {
      const key = keyOf(l.value);
      if (!known.has(key) && !results.has(key)) return null;
      // Deux emplois du même nombre : l'un peut être une constante (60 minutes, « 2 × » d'un périmètre).
      if (used.has(key)) return null;
      used.add(key);
    }
    const out = result.node.lit.value;
    if (known.has(keyOf(out)) || results.has(keyOf(out)) || !eq(evalSteps(expr).at(-1) as Rat, out)) return null;
    results.add(keyOf(out));
    steps.push({ expr, result });
  }
  // Tous les nombres de l'énoncé servent, et chaque résultat intermédiaire sert à la suite.
  if ([...known].some((k) => !used.has(k)) || steps.slice(0, -1).some((s) => !used.has(keyOf((s.result.node as { lit: Literal }).lit.value)))) return null;

  const run = (map: Mapping) => {
    const current = new Map(map);
    const values: Rat[] = [];
    const lines: string[] = [];
    for (const { expr, result } of steps) {
      const done = evalSteps(expr, current);
      const out = done.at(-1) as Rat;
      lines.push(`$${displayed(rewrite(expr.source, current, expr.literals))} = ${latex(out)}$`);
      current.set(keyOf((result.node as { lit: Literal }).lit.value), out);
      values.push(...done);
    }
    return { values, explanation: `<p>${lines.join(", puis ")}.</p>` };
  };
  return { literals: numbers, keep: [], steps: (map) => run(map).values, explain: (map) => run(map).explanation };
}
