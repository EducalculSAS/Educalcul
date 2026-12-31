/** Lecture d'un calcul (LaTeX simple ou texte) et évaluation exacte avec les nombres d'origine ou remplacés. */
import { NUMBER_SOURCE, keyOf, mapped, readLiteral, type Literal, type Mapping } from "./literals";
import { add, div, mul, neg, pow, rat, sub, isInt, sign, type Rat } from "./rational";

export type Node =
  | { k: "num"; lit: Literal }
  | { k: "var" }
  | { k: "neg"; a: Node }
  | { k: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: Node; b: Node };

export interface Expr { source: string; node: Node; literals: Literal[]; exponents: Literal[] }

const TOKEN = new RegExp(
  `\\s+|\\\\[,;! ]|\\\\quad|\\\\left|\\\\right|~|(?<num>${NUMBER_SOURCE})|(?<frac>\\\\[dt]?frac)|(?<times>\\\\times|\\\\cdot|×|\\*)|(?<div>\\\\div|÷|:|/)|(?<pct>\\\\%|%)|(?<sup>[²³])|(?<minus>-|−|–)|(?<op>[+^(){}])|(?<of>\\bde\\b)|(?<name>[a-z])`,
  "y",
);
type Token = { type: string; text: string; at: number };

function tokens(source: string): Token[] {
  const out: Token[] = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < source.length) {
    const at = TOKEN.lastIndex;
    const m = TOKEN.exec(source);
    if (!m) throw new Error("écriture inconnue");
    const found = Object.entries(m.groups ?? {}).find(([, v]) => v !== undefined);
    if (found) out.push({ type: found[0], text: found[1] as string, at });
  }
  return out;
}

/** `variable` : la lettre inconnue acceptée ; sans elle, « x » entre deux nombres vaut « fois ». */
export function parseExpr(source: string, variable?: string): Expr | null {
  try {
    const list = tokens(source);
    let i = 0;
    const literals: Literal[] = [];
    const exponents: Literal[] = [];
    const peek = () => list[i];
    const isOp = (t: Token | undefined, text: string) => !!t && (t.type === "op" || t.type === "minus") && (t.type === "minus" ? "-" : t.text) === text;
    const take = (text: string) => { if (!isOp(list[i], text)) throw new Error("attendu " + text); i++; };
    const group = (open: string, close: string): Node => { take(open); const n = sum(); take(close); return n; };

    const atom = (): Node => {
      const t = peek();
      if (!t) throw new Error("incomplet");
      if (t.type === "num") { i++; const lit = readLiteral(t.text, t.at); literals.push(lit); return { k: "num", lit }; }
      if (t.type === "frac") { i++; const a = group("{", "}"); const b = group("{", "}"); return { k: "bin", op: "/", a, b }; }
      if (variable && t.type === "name" && t.text === variable) { i++; return { k: "var" }; }
      if (t.text === "(") return group("(", ")");
      if (t.text === "{") return group("{", "}");
      throw new Error("inattendu");
    };
    const factor = (): Node => {
      let node = atom();
      for (;;) {
        const t = peek();
        if (t?.type === "sup") { i++; node = { k: "bin", op: "^", a: node, b: exponent(readLiteral(t.text === "²" ? "2" : "3", t.at), false) }; }
        else if (isOp(t, "^")) {
          i++;
          const braced = isOp(peek(), "{");
          if (braced) i++;
          let minus = false;
          if (isOp(peek(), "-")) { minus = true; i++; }
          const e = peek();
          if (e?.type !== "num") throw new Error("exposant");
          i++;
          if (braced) take("}");
          const node2 = exponent(readLiteral(e.text, e.at), true);
          node = { k: "bin", op: "^", a: node, b: minus ? { k: "neg", a: node2 } : node2 };
        } else if (t?.type === "pct") { i++; node = { k: "bin", op: "/", a: node, b: { k: "num", lit: readLiteral("100") } }; }
        else return node;
      }
    };
    // Les exposants ne changent jamais : ce sont eux qui font le type de l'exercice.
    const exponent = (lit: Literal, written: boolean): Node => { if (written) exponents.push(lit); return { k: "num", lit }; };
    const unary = (): Node => (isOp(peek(), "-") ? (i++, { k: "neg", a: unary() }) : factor());
    const product = (): Node => {
      let node = unary();
      for (;;) {
        const t = peek();
        if (t?.type === "times" || t?.type === "of" || (!variable && t?.type === "name" && t.text === "x")) { i++; node = { k: "bin", op: "*", a: node, b: unary() }; }
        else if (t?.type === "div") { i++; node = { k: "bin", op: "/", a: node, b: unary() }; }
        // Multiplication sous-entendue : 3x, 2(x + 1).
        else if (t && (t.text === "(" || (variable && t.type === "name" && t.text === variable))) node = { k: "bin", op: "*", a: node, b: factor() };
        else return node;
      }
    };
    const sum = (): Node => {
      let node = product();
      for (;;) {
        if (isOp(peek(), "+")) { i++; node = { k: "bin", op: "+", a: node, b: product() }; }
        else if (isOp(peek(), "-")) { i++; node = { k: "bin", op: "-", a: node, b: product() }; }
        else return node;
      }
    };
    const node = sum();
    return i === list.length ? { source, node, literals, exponents } : null;
  } catch {
    return null;
  }
}

/**
 * Valeur de chaque étape du calcul, la dernière étant le résultat. Les exposants sont lus tels quels.
 */
export function evalSteps(expr: Expr, map: Mapping = new Map(), x?: Rat): Rat[] {
  const steps: Rat[] = [];
  const run = (n: Node, fixed: boolean): Rat => {
    let v: Rat;
    if (n.k === "num") v = fixed ? n.lit.value : mapped(map, n.lit.value);
    else if (n.k === "var") { if (!x) throw new Error("inconnue"); v = x; }
    else if (n.k === "neg") v = neg(run(n.a, fixed));
    else {
      const a = run(n.a, fixed);
      const b = run(n.b, fixed || n.op === "^");
      v = n.op === "+" ? add(a, b) : n.op === "-" ? sub(a, b) : n.op === "*" ? mul(a, b) : n.op === "/" ? div(a, b) : pow(a, b);
    }
    steps.push(v);
    return v;
  };
  run(expr.node, false);
  return steps;
}

export const evaluate = (expr: Expr, map?: Mapping, x?: Rat) => evalSteps(expr, map, x).at(-1) as Rat;

/** Même genre de calcul qu'à l'origine : chaque étape garde son signe, et reste entière si elle l'était. */
export function sameShape(before: Rat[], after: Rat[]): boolean {
  return before.length === after.length && before.every((b, i) => {
    const a = after[i];
    return sign(a) === sign(b) && (!isInt(b) || isInt(a));
  });
}

/** Ordre de grandeur conservé (et pas de résultat absurde). */
export function sameScale(before: Rat, after: Rat): boolean {
  if (before.n === BigInt(0)) return after.n === BigInt(0);
  const ratio = Math.abs((Number(after.n) / Number(after.d)) / (Number(before.n) / Number(before.d)));
  return ratio >= 0.2 && ratio <= 5;
}

export const same = (a: Rat, b: Rat) => keyOf(a) === keyOf(b);
export const HUNDRED = rat(BigInt(100));
