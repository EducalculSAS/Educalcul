/** Polynômes en x à coefficients entiers : écriture et lecture exacte de la réponse de l'élève (même lecteur que les variantes). */
import { parseExpr, type Node } from "@/lib/variant/expr";
import { superscript, gcd } from "./numbers";

/** Coefficients par degré : [6, -5, 1] = x² − 5x + 6. */
export type Poly = number[];

const trim = (p: Poly): Poly => {
  const out = [...p];
  while (out.length > 1 && out[out.length - 1] === 0) out.pop();
  return out;
};
export const addPoly = (a: Poly, b: Poly, sign = 1): Poly =>
  trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + sign * (b[i] ?? 0)));
export function mulPoly(a: Poly, b: Poly): Poly {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { out[i + j] += x * y; }));
  return trim(out);
}
export const samePoly = (a: Poly, b: Poly) => a.length === b.length && a.every((v, i) => v === b[i]);

export function formatPoly(p: Poly): string {
  const terms: string[] = [];
  for (let d = p.length - 1; d >= 0; d--) {
    const c = p[d];
    if (!c) continue;
    const x = d === 0 ? "" : d === 1 ? "x" : `x${superscript(d)}`;
    const body = `${Math.abs(c) === 1 && d > 0 ? "" : Math.abs(c)}${x}`;
    terms.push(terms.length ? `${c < 0 ? "−" : "+"} ${body}` : `${c < 0 ? "−" : ""}${body}`);
  }
  return terms.join(" ") || "0";
}

function toPoly(n: Node): Poly | null {
  if (n.k === "num") {
    const { n: num, d } = n.lit.value;
    return d === BigInt(1) ? [Number(num)] : null;
  }
  if (n.k === "var") return [0, 1];
  if (n.k === "neg") {
    const a = toPoly(n.a);
    return a && mulPoly([-1], a);
  }
  const a = toPoly(n.a);
  const b = toPoly(n.b);
  if (!a || !b) return null;
  if (n.op === "+") return addPoly(a, b);
  if (n.op === "-") return addPoly(a, b, -1);
  if (n.op === "*") return mulPoly(a, b);
  // Puissance : exposant entier petit, sinon « x^999999 » figerait le navigateur.
  if (n.op === "^" && b.length === 1 && b[0] >= 0 && b[0] <= 6) return Array.from({ length: b[0] }).reduce<Poly>((acc) => mulPoly(acc, a), [1]);
  return null;
}

const isMonomial = (n: Node): boolean =>
  n.k === "num" || n.k === "var" || (n.k === "neg" ? isMonomial(n.a) : n.op !== "+" && n.op !== "-" && isMonomial(n.a) && isMonomial(n.b));

function terms(n: Node): Node[] {
  return n.k === "bin" && (n.op === "+" || n.op === "-") ? [...terms(n.a), ...terms(n.b)] : [n];
}

/** Développée et réduite : une somme de monômes, un seul par degré. */
function isExpanded(n: Node): boolean {
  const list = terms(n);
  if (!list.every(isMonomial)) return false;
  const degrees = list.map((t) => (toPoly(t)?.length ?? 0) - 1);
  return new Set(degrees).size === degrees.length;
}

function factors(n: Node): Node[] {
  if (n.k === "neg") return factors(n.a);
  if (n.k === "bin" && n.op === "*") return [...factors(n.a), ...factors(n.b)];
  if (n.k === "bin" && n.op === "^") return factors(n.a);
  return [n];
}

/** Factorisée à fond : chaque facteur contenant x est du premier degré, sans nombre commun à sortir. */
function isFactored(n: Node): boolean {
  return factors(n).every((f) => {
    const p = toPoly(f);
    return !!p && (p.length === 1 || (p.length === 2 && gcd(p[0], p[1]) === 1));
  });
}

export type PolyVerdict = "right" | "wrong" | "form" | "unreadable";

export function checkPoly(input: string, expected: Poly, form: "expand" | "factor"): PolyVerdict {
  const expr = parseExpr(input.toLowerCase(), "x");
  const value = expr && toPoly(expr.node);
  if (!expr || !value) return "unreadable";
  if (!samePoly(value, expected)) return "wrong";
  return (form === "expand" ? isExpanded(expr.node) : isFactored(expr.node)) ? "right" : "form";
}
