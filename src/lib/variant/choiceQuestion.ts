/** Choix parmi des nombres comparés (« plus grands que », « entre ») ou parmi des calculs (« quel calcul donne »). */
import { seededShuffle } from "@/lib/seededShuffle";
import { latex, displayed } from "./computation";
import { evalSteps, evaluate, parseExpr, sameScale, sameShape, type Expr } from "./expr";
import { literalsOf, rewrite, type Literal, type Mapping } from "./literals";
import { cmp, eq, type Rat } from "./rational";
import { numbered, rewriteHtml } from "./text";
import { stemOf, type Question, type Recognized } from "./types";
import { parseValue } from "./value";

const correctOf = (q: Question) => new Set((Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(String));

/** La même question avec ses choix réécrits, mélangés. */
function rebuilt(q: Question, options: string[], map: Mapping, random: () => number, explanation: string): Question | null {
  if (new Set(options).size !== options.length) return null;
  const correct = correctOf(q);
  const right = options.filter((_, i) => correct.has(q.options![i]));
  const key = stemOf(q);
  return { ...q, [key]: rewriteHtml(q[key] as string, map), options: seededShuffle(options, String(random())), correctAnswer: Array.isArray(q.correctAnswer) ? right : right[0], explanation };
}

const BIGGER = /^quels? (?:sont les )?nombres? (?:est|sont) (?:strictement )?(?:plus grands?|supérieurs?) (?:que|à) ⟦0⟧ ?\?$/i;
const SMALLER = /^quels? (?:sont les )?nombres? (?:est|sont) (?:strictement )?(?:plus petits?|inférieurs?) (?:que|à) ⟦0⟧ ?\?$/i;
const BETWEEN = /^quels? nombres? (?:est|sont) (?:compris )?entre ⟦0⟧ et ⟦1⟧ ?\?$/i;
const EXTREME = /^(?:quel est )?(?:le )?(?:quel )?(?:est le )?plus (grand|petit) (?:de ces )?nombres? ?\?$/i;

/** Les tirages gardent l'ordre des nombres : la bonne réponse reste donc la même, on le revérifie. */
export function comparisonChoice(q: Question): Recognized | null {
  const sk = numbered(q[stemOf(q)]);
  const values = (q.options ?? []).map((o) => parseValue(o));
  if (!sk || values.length < 2 || values.some((v) => !v) || new Set(values.map((v) => v!.unit)).size > 1) return null;
  const bounds = sk.maths.map((m) => parseValue(m)?.value);
  if (bounds.some((b) => !b)) return null;
  const extreme = EXTREME.exec(sk.text);
  const test = BIGGER.test(sk.text) ? (v: Rat, b: Rat[]) => cmp(v, b[0]) > 0
    : SMALLER.test(sk.text) ? (v: Rat, b: Rat[]) => cmp(v, b[0]) < 0
    : BETWEEN.test(sk.text) ? (v: Rat, b: Rat[]) => cmp(v, b[0]) > 0 && cmp(v, b[1]) < 0
    : extreme ? (v: Rat, _: Rat[], all: Rat[]) => all.every((o) => (/grand/i.test(extreme[1]) ? cmp(v, o) >= 0 : cmp(v, o) <= 0))
    : null;
  if (!test) return null;
  const correct = correctOf(q);
  const holds = (numbers: Rat[], limits: Rat[]) => q.options!.every((o, i) => test(numbers[i], limits, numbers) === correct.has(o));
  if (!holds(values.map((v) => v!.value), bounds as Rat[])) return null;
  const literals = [...sk.maths.flatMap(literalsOf), ...q.options!.flatMap(literalsOf)];
  return {
    literals,
    keep: [],
    make: (map, random) => {
      const options = q.options!.map((o) => rewrite(o, map));
      const limits = sk.maths.map((m) => parseValue(rewrite(m, map))!.value);
      if (!holds(options.map((o) => parseValue(o)!.value), limits)) return null;
      const right = options.filter((_, i) => correct.has(q.options![i]));
      return rebuilt(q, options, map, random, `<p>La bonne réponse : ${right.join(" ; ")}.</p>`);
    },
  };
}

const WHICH = /^quel calcul (?:donne|fait|est égal à) ⟦0⟧ ?\?$/i;
const source = (option: string) => option.replace(/\$/g, "").trim();

/** « Quel calcul donne 37 ? » : les nombres des calculs changent, le résultat demandé suit la bonne réponse. */
export function calculationChoice(q: Question): Recognized | null {
  const sk = numbered(q[stemOf(q)]);
  if (!sk || !WHICH.test(sk.text)) return null;
  const target = parseValue(sk.maths[0])?.value;
  const exprs = (q.options ?? []).map((o) => parseExpr(source(o)));
  const correct = correctOf(q);
  if (!target || correct.size !== 1 || exprs.some((e) => !e || e.node.k === "num")) return null;
  const list = exprs as Expr[];
  if (!list.every((e, i) => eq(evaluate(e), target) === correct.has(q.options![i]))) return null;
  const right = q.options!.findIndex((o) => correct.has(o));
  const stemNumber: Literal = literalsOf(sk.maths[0])[0];
  return {
    literals: list.flatMap((e) => e.literals),
    keep: list.flatMap((e) => e.exponents),
    make: (map, random) => {
      const results: Rat[] = [];
      for (const e of list) {
        const [before, after] = [evalSteps(e), evalSteps(e, map)];
        if (!sameShape(before, after) || !sameScale(before.at(-1) as Rat, after.at(-1) as Rat)) return null;
        results.push(after.at(-1) as Rat);
      }
      const goal = results[right];
      if (eq(goal, target) || results.some((r, i) => i !== right && eq(r, goal))) return null;
      const goalMap: Mapping = new Map([...map, [`${stemNumber.value.n}/${stemNumber.value.d}`, goal]]);
      const options = q.options!.map((o) => rewriteHtml(o, map));
      return rebuilt(q, options, goalMap, random, `<p>$${displayed(rewrite(list[right].source, map, list[right].literals))} = ${latex(goal)}$.</p>`);
    },
  };
}
