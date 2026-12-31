/**
 * Fractions : « forme irréductible de 45/60 » et « quelle fraction est égale à 3/4 ». Les nombres sont liés entre eux
 * (45 = 15 × 3), un tirage indépendant ne les garderait pas : la famille est reconstruite entière.
 */
import { seededShuffle } from "@/lib/seededShuffle";
import { readLiteral } from "./literals";
import { numbered } from "./text";
import { stemOf, type Question, type Recognized } from "./types";

type Frac = [number, number];
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** « $\frac{45}{60}$ » seulement : rien avant, rien après. */
function fraction(raw: unknown): { pair: Frac; write: (f: Frac) => string } | null {
  const m = /^(\$?\s*)\\([dt]?frac)\{(\d+)\}\{(\d+)\}(\s*\$?)$/.exec(String(raw).trim());
  if (!m) return null;
  const pair: Frac = [Number(m[3]), Number(m[4])];
  return pair[0] > 0 && pair[1] > 0 && pair[0] < 10000 && pair[1] < 10000 ? { pair, write: ([n, d]) => `${m[1]}\\${m[2]}{${n}}{${d}}${m[5]}` } : null;
}

const REDUCE = /^(?:quelle est la (?:forme|fraction) irréductible (?:de|égale à)|simplifie(?: au maximum)?(?: la fraction)?|rends irréductible(?: la fraction)?|écris sous forme irréductible(?: la fraction)?) ?:? ?⟦0⟧ ?[.?]?$/i;
const EQUAL = /^quelles? (?:sont les )?fractions? (?:est|sont) (?:égales?|égaux) à ⟦0⟧ ?\?$/i;

export function fractionQuestion(q: Question): Recognized | null {
  const sk = numbered(q[stemOf(q)]);
  if (!sk || sk.maths.length !== 1) return null;
  const reduce = REDUCE.test(sk.text);
  if (!reduce && !EQUAL.test(sk.text)) return null;
  const given = fraction(`$${sk.maths[0]}$`);
  if (!given) return null;
  const [n, d] = given.pair;
  const g = gcd(n, d);
  const [p, r] = [n / g, d / g];
  const options = (q.options ?? []).map(fraction);
  const typed = q.type === "text_input";
  const correct = new Set((Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).map(String));
  if (p === r || r === 1) return null;
  /** Même valeur que la fraction de l'énoncé. */
  const equal = ([a, b]: Frac) => a * d === b * n;
  const right = ([a, b]: Frac) => (reduce ? equal([a, b]) && gcd(a, b) === 1 : equal([a, b]));
  if (typed) {
    const answer = fraction(q.correctAnswer);
    if (!reduce || g === 1 || !answer || !right(answer.pair)) return null;
  } else if (options.length < 2 || options.some((o) => !o) || !options.every((o, i) => right(o!.pair) === correct.has(q.options![i]))) return null;
  if (reduce && g === 1) return null;

  return {
    // Aucun tirage indépendant : un nombre factice pour que la graine avance.
    literals: [readLiteral("7")],
    keep: [],
    make: (_, random) => {
      const pick = (low: number, high: number) => low + Math.floor(random() * (high - low + 1));
      const top = Math.max(p, r) > 9 ? 25 : 9;
      const [a, b] = [pick(1, top), pick(2, top)];
      if (gcd(a, b) !== 1 || (a < b) !== (p < r) || (a === p && b === r)) return null;
      const k = reduce ? pick(2, Math.max(3, Math.min(12, g + 3))) : 1;
      const stem = given.write([a * k, b * k]).replace(/\$/g, "");
      const key = stemOf(q);
      const next: Question = { ...q, [key]: (q[key] as string).replace(sk.maths[0], () => stem) };
      const simplified = reduce ? `\\dfrac{${a * k}}{${b * k}} = \\dfrac{${a * k} \\div ${k}}{${b * k} \\div ${k}} = \\dfrac{${a}}{${b}}` : `\\dfrac{${a}}{${b}}`;
      if (typed) return { ...next, correctAnswer: fraction(q.correctAnswer)!.write([a, b]), explanation: `<p>$${simplified}$.</p>` };
      const used = new Set<string>();
      const written = options.map((o, i) => {
        const [x, y] = o!.pair;
        let f: Frac;
        if (correct.has(q.options![i])) {
          const m = reduce ? 1 : x / p;
          f = Number.isInteger(m) ? [a * m, b * m] : [0, 0];
        } else if (reduce && equal(o!.pair)) {
          const m = x % p === 0 && x / p > 1 ? x / p : 2 + i;
          f = [a * m, b * m];
        } else if (x * p === y * r) f = [b, a];
        else {
          const m = !reduce && x % p === 0 ? x / p : 1;
          f = [a * m + pick(1, 3), b * m];
          if (f[0] * b === f[1] * a) return null;
        }
        if (!f[0] || used.has(f.join("/"))) return null;
        used.add(f.join("/"));
        return o!.write(f);
      });
      if (written.some((w) => w === null)) return null;
      const list = written as string[];
      const good = list.filter((_, i) => correct.has(q.options![i]));
      const explanation = reduce ? `<p>$${simplified}$.</p>` : `<p>${good.join(" et ")} ${good.length > 1 ? "valent" : "vaut"} $${simplified}$.</p>`;
      return { ...next, options: seededShuffle(list, String(random())), correctAnswer: Array.isArray(q.correctAnswer) ? good : good[0], explanation };
    },
  };
}
