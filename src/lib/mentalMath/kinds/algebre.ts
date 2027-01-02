import { between, num, type Kind, type Question, type Rand } from "../base";
import { formatPoly, mulPoly, type Poly } from "../polynomial";
import { gcd } from "../numbers";

const bin = (a: number, b: number) => `(${formatPoly([b, a])})`;
const nonZero = (rand: Rand, max: number) => between(rand, 1, max) * (rand() < 0.5 ? -1 : 1);
/** Couple (a, b) sans facteur commun : « (ax + b) » ne se factorise plus. */
function coprime(rand: Rand, maxA: number, maxB: number): [number, number] {
  const a = between(rand, 1, maxA);
  let b = nonZero(rand, maxB);
  while (gcd(a, b) !== 1) b = nonZero(rand, maxB);
  return [a, b];
}
/** « ax + b » avec le bon signe. */
const affine = (a: number, b: number) => formatPoly([b, a]);

const equation = (prompt: string, x: number, explanation: string): Question => ({ ask: "Trouve x", prompt, value: x, solution: `x = ${num(x)}`, explanation, kind: "number" });
const expand = (prompt: string, value: Poly, explanation: string): Question => ({ ask: "Développe et réduis", prompt, value, solution: formatPoly(value), explanation, kind: "expand" });
const factor = (value: Poly, solution: string, explanation: string): Question => ({ ask: "Factorise", prompt: formatPoly(value), value, solution, explanation, kind: "factor" });

/** Une identité au hasard, à développer ou à factoriser. */
function identity(min: number, max: number, rand: Rand) {
  const kind = between(rand, 0, 2);
  const [a, drawn] = max <= 3 ? [1, between(rand, min, 10)] : coprime(rand, Math.min(max, 5), 9);
  const b = Math.abs(drawn) * (kind === 1 ? -1 : 1);
  const prompt = kind === 2 ? `${bin(a, -b)}${bin(a, b)}` : `${bin(a, b)}²`;
  const value = kind === 2 ? mulPoly([-b, a], [b, a]) : mulPoly([b, a], [b, a]);
  const rule = ["(a + b)² = a² + 2ab + b²", "(a − b)² = a² − 2ab + b²", "(a − b)(a + b) = a² − b²"][kind];
  return { prompt, value, how: `${rule}, avec a = ${formatPoly([0, a])} et b = ${Math.abs(b)}.` };
}

/** Calcul littéral et équations. */
export const ALGEBRE = {
  substitute: {
    label: (_, max) => `Calculer une expression pour une valeur de x (jusqu'à ${max})`,
    range: [2, 50],
    make: (min, max, rand) => {
      const a = between(rand, 2, 9), b = between(rand, 1, 12), x = between(rand, min, max);
      return { ask: "Calcule", prompt: `${affine(a, b)} pour x = ${x}`, value: a * x + b, solution: num(a * x + b), explanation: `${a} × ${x} + ${b} = ${a * x + b}.`, kind: "number" };
    },
  },
  equationSimple: {
    label: (_, max) => `Équations x + a = b et ax = b (jusqu'à ${max})`,
    range: [2, 100],
    make: (min, max, rand) => {
      const x = between(rand, min, max), a = between(rand, 2, 12);
      return rand() < 0.5
        ? equation(`x + ${a} = ${x + a}`, x, `On retranche ${a} des deux côtés : x = ${x + a} − ${a} = ${x}.`)
        : equation(`${a}x = ${a * x}`, x, `On divise les deux côtés par ${a} : x = ${a * x} ÷ ${a} = ${x}.`);
    },
  },
  equation: {
    label: (_, max) => `Équations ax + b = c (solutions jusqu'à ${max})`,
    range: [2, 50],
    make: (_, max, rand) => {
      const x = between(rand, -max, max), a = between(rand, 2, 9), b = nonZero(rand, 15);
      const c = a * x + b;
      return equation(`${affine(a, b)} = ${num(c)}`, x, `${a}x = ${num(c)} ${b < 0 ? "+" : "−"} ${Math.abs(b)} = ${num(c - b)}, puis x = ${num(c - b)} ÷ ${a} = ${num(x)}.`);
    },
  },
  equationBoth: {
    label: (_, max) => `Équations avec x des deux côtés (solutions jusqu'à ${max})`,
    range: [2, 50],
    make: (_, max, rand) => {
      const x = between(rand, -max, max), a = between(rand, 2, 9), b = nonZero(rand, 15);
      let c = between(rand, -6, 8);
      if (c === a || c === 0) c = a + 2;
      const e = a * x + b - c * x;
      return equation(`${affine(a, b)} = ${affine(c, e)}`, x, `On rassemble les x à gauche et les nombres à droite : ${affine(a - c, 0)} = ${num(e - b)}, donc x = ${num(x)}.`);
    },
  },
  develop: {
    label: (_, max) => `Développer k(ax + b), k jusqu'à ${max}`,
    range: [2, 20],
    make: (min, max, rand) => {
      const k = between(rand, min, max) * (rand() < 0.3 ? -1 : 1), a = between(rand, 1, 6), b = nonZero(rand, 9);
      const value = mulPoly([k], [b, a]);
      return expand(`${formatPoly([k])}${bin(a, b)}`, value, `On multiplie chaque terme de la parenthèse par ${formatPoly([k])} : ${formatPoly(value)}.`);
    },
  },
  developDouble: {
    label: (_, max) => `Développer deux parenthèses (coefficients jusqu'à ${max})`,
    range: [1, 9],
    make: (_, max, rand) => {
      const a = between(rand, 1, max), c = between(rand, 1, Math.min(max, 4)), b = nonZero(rand, 9), e = nonZero(rand, 9);
      const value = mulPoly([b, a], [e, c]);
      return expand(`${bin(a, b)}${bin(c, e)}`, value, `Double distributivité : ${formatPoly([0, 0, a * c])}, puis les x (${formatPoly([0, a * e])} et ${formatPoly([0, b * c])}), puis ${formatPoly([b * e])}. Total : ${formatPoly(value)}.`);
    },
  },
  identityExpand: {
    label: () => "Développer avec les identités remarquables",
    range: [1, 9],
    make: (min, max, rand) => {
      const { prompt, value, how } = identity(min, max, rand);
      return expand(prompt, value, how);
    },
  },
  identityFactor: {
    label: () => "Factoriser avec les identités remarquables",
    range: [1, 9],
    make: (min, max, rand) => {
      const { prompt, value, how } = identity(min, max, rand);
      return factor(value, prompt, how);
    },
  },
  factorCommon: {
    label: (_, max) => `Factoriser par un facteur commun (jusqu'à ${max})`,
    range: [2, 12],
    make: (min, max, rand) => {
      const k = between(rand, min, max);
      const [a, b] = coprime(rand, 5, 9);
      const x = rand() < 0.5;
      const common = formatPoly(x ? [0, k] : [k]);
      return factor(mulPoly(x ? [0, k] : [k], [b, a]), `${common}${bin(a, b)}`, `${common} est commun aux deux termes : on le met en facteur.`);
    },
  },
  factorTrinomial: {
    label: (_, max) => `Factoriser x² + sx + p (racines jusqu'à ${max})`,
    range: [2, 12],
    make: (_, max, rand) => {
      const p = nonZero(rand, max);
      let q = nonZero(rand, max);
      // Des racines opposées relèvent des identités remarquables.
      if (q === -p) q = p;
      return factor(mulPoly([p, 1], [q, 1]), `${bin(1, p)}${bin(1, q)}`, `On cherche deux nombres de somme ${formatPoly([p + q])} et de produit ${formatPoly([p * q])} : ${formatPoly([p])} et ${formatPoly([q])}.`);
    },
  },
} satisfies Record<string, Kind>;
