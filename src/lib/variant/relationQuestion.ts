/** Égalités et comparaisons : vrai/faux, « quelles égalités sont vraies ? », classement vrai/faux. */
import { seededShuffle } from "@/lib/seededShuffle";
import { evalSteps, evaluate, parseExpr, sameScale, sameShape, type Expr } from "./expr";
import { keyOf, type Mapping } from "./literals";
import { add, cmp, decimalsOf, eq, neg, sign, sub, toNumber, type Rat } from "./rational";
import { latex, displayed } from "./computation";
import { numbered, rewriteHtml, type Skeleton } from "./text";
import { stemOf, type Question, type Recognized } from "./types";
import { rewrite } from "./literals";

const SIGNS: [RegExp, string][] = [
  [/\\leq?(?![a-z])|≤|⩽|<=/, "<="], [/\\geq?(?![a-z])|≥|⩾|>=/, ">="], [/\\neq?(?![a-z])|≠/, "!="], [/\\lt(?![a-z])|</, "<"], [/\\gt(?![a-z])|>/, ">"], [/=/, "="],
];
const HOLDS: Record<string, (c: number) => boolean> = { "=": (c) => c === 0, "!=": (c) => c !== 0, "<": (c) => c < 0, ">": (c) => c > 0, "<=": (c) => c <= 0, ">=": (c) => c >= 0 };

interface Relation { left: Expr; right: Expr; sign: string; truth: boolean; shown: string }

function relation(source: string): Relation | null {
  const found = SIGNS.filter(([p]) => p.test(source));
  if (found.length !== 1 && !(found.length === 2 && found[1][1] === "=")) return null;
  const [pattern, name] = found[0];
  const sides = source.split(pattern);
  if (sides.length !== 2) return null;
  const [left, right] = sides.map((s) => parseExpr(s.trim()));
  if (!left || !right || (left.node.k === "num" && right.node.k === "num" && name === "=")) return null;
  try {
    return { left, right, sign: name, truth: HOLDS[name](cmp(evaluate(left), evaluate(right))), shown: source };
  } catch {
    return null;
  }
}

const WORDS: [RegExp, string][] = [
  [/^(⟦\d+⟧) (?:est égale? à|vaut|fait|donne) (⟦\d+⟧)$/i, "="],
  [/^(⟦\d+⟧) est (?:strictement )?(?:plus grande?|supérieure?) (?:que|à) (⟦\d+⟧)$/i, ">"],
  [/^(⟦\d+⟧) est (?:strictement )?(?:plus petite?|inférieure?) (?:que|à) (⟦\d+⟧)$/i, "<"],
  [/^(⟦\d+⟧) et (⟦\d+⟧) (?:sont (?:égales|égaux|des fractions égales|le même nombre))$/i, "="],
  [/^(⟦\d+⟧)$/, ""],
];
const PHRASES: [RegExp, string][] = [
  [/^le double de (⟦0⟧) est (⟦1⟧)$/i, "2 \\times {0} = {1}"],
  [/^le triple de (⟦0⟧) est (⟦1⟧)$/i, "3 \\times {0} = {1}"],
  [/^la moitié de (⟦0⟧) est (⟦1⟧)$/i, "{0} \\div 2 = {1}"],
  [/^la somme de (⟦0⟧) et (?:de )?(⟦1⟧) (?:est|vaut) (⟦2⟧)$/i, "{0} + {1} = {2}"],
  [/^le produit de (⟦0⟧) (?:et|par) (?:de )?(⟦1⟧) (?:est|vaut) (⟦2⟧)$/i, "{0} \\times {1} = {2}"],
  [/^le quotient de (⟦0⟧) par (⟦1⟧) (?:est|vaut) (⟦2⟧)$/i, "{0} \\div {1} = {2}"],
  [/^le complément de (⟦0⟧) à (⟦1⟧) est (⟦2⟧)$/i, "{1} - {0} = {2}"],
  [/^(⟦0⟧) (?:%|\\%) de (⟦1⟧)(?: ?€)? (?:vaut|est égal à|font) (⟦2⟧)(?: ?€)?$/i, "{0} \\div 100 \\times {1} = {2}"],
];

/** L'affirmation d'un vrai/faux, ou rien si la phrase dit autre chose qu'une relation entre nombres. */
function sentence(sk: Skeleton): Relation | null {
  const text = sk.text.replace(/^(?:vrai ou faux ?:|on a|l'égalité|l'inégalité) ?/i, "").replace(/ est (?:vraie|juste)\.?$/i, "").replace(/\s*\.$/, "").replace(/^(?:le nombre|les fractions|le calcul) /i, "");
  const fill = (formula: string) => formula.replace(/\{(\d)\}/g, (_, i) => sk.maths[Number(i)].replace(/\\%/g, ""));
  for (const [pattern, formula] of PHRASES) if (pattern.test(text)) return relation(fill(formula));
  for (const [pattern, name] of WORDS) {
    const m = pattern.exec(text);
    if (!m) continue;
    const at = (s: string) => sk.maths[Number(s.slice(1, -1))];
    return relation(name ? `${at(m[1])} ${name} ${at(m[2])}` : at(m[1]));
  }
  return null;
}

/** « = 0,75 », ou « ≈ 0,5714 » quand l'écriture décimale ne s'arrête pas. */
const about = (v: Rat) => (decimalsOf(v) === null ? `\\approx ${toNumber(v).toFixed(4).replace(".", "{,}")}` : `= ${latex(v)}`);

/**
 * La correspondance propre à une relation. « calcul = nombre » : le nombre suit le calcul (avec le même écart quand
 * c'est faux). Sinon les deux côtés suivent les nombres tirés, et le vrai/faux doit rester le même.
 */
function follow(r: Relation, map: Mapping): { map: Mapping; explanation: string } | null {
  const inLeft = new Set([...r.left.literals, ...r.left.exponents].map((l) => keyOf(l.value)));
  const result = resultOf(r);
  const computed = result && !inLeft.has(keyOf(result.value)) ? result.value : null;
  const own = new Map(map);
  if (computed) own.delete(keyOf(computed));
  const [l0, l1] = [evalSteps(r.left), evalSteps(r.left, own)];
  if (!sameShape(l0, l1) || !sameScale(l0.at(-1) as Rat, l1.at(-1) as Rat)) return null;
  const left = l1.at(-1) as Rat;
  if (computed) {
    const was = l0.at(-1) as Rat;
    const stated = evaluate(r.right);
    // Le piège d'origine est gardé : le signe oublié reste un signe oublié, sinon le même écart.
    const right = eq(stated, neg(was)) && !eq(stated, was) ? neg(left) : add(left, sub(stated, was));
    if (sign(right) !== sign(stated) && sign(right) !== 0) return null;
    own.set(keyOf(computed), sign(right) < 0 ? neg(right) : right);
    const shown = displayed(rewrite(r.left.source, own, r.left.literals));
    return { map: own, explanation: `$${shown} = ${latex(left)}$` };
  }
  const [r0, r1] = [evalSteps(r.right), evalSteps(r.right, own)];
  const right = r1.at(-1) as Rat;
  if (!sameShape(r0, r1) || HOLDS[r.sign](cmp(left, right)) !== r.truth) return null;
  const side = (e: Expr, v: Rat) => `$${displayed(rewrite(e.source, own, e.literals))} ${about(v)}$`;
  const sides = [[r.left, left], [r.right, right]] as const;
  const worked = sides.filter(([e]) => e.node.k !== "num").map(([e, v]) => side(e, v));
  return { map: own, explanation: worked.join(" et ") || sides.map(([, v]) => `$${latex(v)}$`).join(" et ") };
}

/** « … = 12 » ou « … = -12 » : le nombre annoncé. */
function resultOf(r: Relation) {
  const node = r.right.node.k === "neg" ? r.right.node.a : r.right.node;
  return r.sign === "=" && node.k === "num" ? node.lit : null;
}

/** Les nombres à tirer : tous, sauf le résultat d'une égalité, qui est recalculé. */
const drawn = (r: Relation) => (resultOf(r) ? r.left.literals : [...r.left.literals, ...r.right.literals]);
const keptIn = (list: Relation[]) => list.flatMap((r) => [...r.left.exponents, ...r.right.exponents]);

const TRUTH = /^(?:true|vrai)$/i;

export function trueFalseQuestion(q: Question): Recognized | null {
  const key = stemOf(q);
  const sk = numbered(q[key]);
  const r = sk && sentence(sk);
  if (!r || !/^(?:true|false|vrai|faux)$/i.test(String(q.correctAnswer)) || TRUTH.test(String(q.correctAnswer)) !== r.truth) return null;
  return {
    literals: drawn(r),
    keep: keptIn([r]),
    make: (map) => {
      const next = follow(r, map);
      return next && { ...q, [key]: rewriteHtml(q[key] as string, next.map), explanation: `<p>${next.explanation} : l'affirmation est ${r.truth ? "vraie" : "fausse"}.</p>` };
    },
  };
}

const ASK = /^(?:parmi (?:ces|les) (?:égalités|comparaisons)(?: suivantes)?, )?(?:coche les |lesquelles de ces )?(?:quelles?|quels|coche)[^⟦]{0,30}?(?:égalités?|comparaisons?|inégalités?)[^⟦]{0,30}?(vraies?|justes?|exactes?|correctes?|fausses?) ?\??\.?$/i;

/** Liste d'affirmations (choix, ou éléments à classer en « Vrai » / « Faux »). */
export function relationList(q: Question): Recognized | null {
  const key = stemOf(q);
  const categorize = q.type === "categorize";
  const texts = categorize ? (q.categoryItems ?? []).map((i) => i.text) : q.options ?? [];
  const list = texts.map((t) => {
    const sk = numbered(t);
    return sk && sentence(sk);
  });
  if (!texts.length || list.some((r) => !r)) return null;
  const relations = list as Relation[];
  const expected = categorize ? (q.categoryItems ?? []).map((i) => i.category) : [];
  if (categorize) {
    if (!expected.every((c, i) => /^(?:vraie?|fausse?|faux|juste)$/i.test(c) && /^(?:vrai|juste)/i.test(c) === relations[i].truth)) return null;
  } else {
    const ask = ASK.exec(numbered(q[key])?.text ?? "");
    const correct = new Set((Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(String));
    if (!ask || !texts.every((t, i) => correct.has(t) === (relations[i].truth !== /^fauss/i.test(ask[1])))) return null;
  }
  return {
    literals: relations.flatMap(drawn),
    keep: keptIn(relations),
    make: (map, random) => {
      const next = relations.map((r) => follow(r, map));
      if (next.some((n) => !n)) return null;
      const rewritten = texts.map((t, i) => rewriteHtml(t, next[i]!.map));
      if (new Set(rewritten).size !== rewritten.length) return null;
      const explanation = `<p>${next.map((n) => n!.explanation).join(" ; ")}.</p>`;
      if (categorize) return { ...q, explanation, categoryItems: rewritten.map((text, i) => ({ text, category: expected[i] })) };
      const correct = new Set((Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(String));
      const right = rewritten.filter((_, i) => correct.has(texts[i]));
      return { ...q, explanation, options: seededShuffle(rewritten, String(random())), correctAnswer: Array.isArray(q.correctAnswer) ? right : right[0] };
    },
  };
}
