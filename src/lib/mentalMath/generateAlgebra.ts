import { formatPoly, mulPoly, type Poly } from "./polynomial";
import { gcd } from "./numbers";
import { between, type Difficulty, type Question, type Rand } from "./base";

type Theme = "developpement" | "factorisation" | "identites";

const bin = (a: number, b: number) => `(${formatPoly([b, a])})`;
const nonZero = (rand: Rand, max: number) => between(rand, 1, max) * (rand() < 0.5 ? -1 : 1);
/** Couple (a, b) sans facteur commun : « (ax + b) » ne se factorise plus. */
function coprime(rand: Rand, maxA: number, maxB: number): [number, number] {
  const a = between(rand, 1, maxA);
  let b = nonZero(rand, maxB);
  while (gcd(a, b) !== 1) b = nonZero(rand, maxB);
  return [a, b];
}

const expand = (prompt: string, value: Poly, explanation: string): Question => ({ ask: "Développe et réduis", prompt, value, solution: formatPoly(value), explanation, kind: "expand" });
const factor = (value: Poly, solution: string, explanation: string): Question => ({ ask: "Factorise", prompt: formatPoly(value), value, solution, explanation, kind: "factor" });

function developpement(d: Difficulty, rand: Rand): Question {
  if (d === 1) {
    const k = between(rand, 2, 9) * (rand() < 0.3 ? -1 : 1), a = between(rand, 1, 6), b = nonZero(rand, 9);
    const value = mulPoly([k], [b, a]);
    return expand(`${formatPoly([k])}${bin(a, b)}`, value, `On multiplie chaque terme de la parenthèse par ${formatPoly([k])} : ${formatPoly(value)}.`);
  }
  const [a, c] = d === 2 ? [1, 1] : [between(rand, 2, 5), between(rand, 1, 4)];
  const b = nonZero(rand, 9), e = nonZero(rand, 9);
  const value = mulPoly([b, a], [e, c]);
  return expand(
    `${bin(a, b)}${bin(c, e)}`,
    value,
    `Double distributivité : ${formatPoly([0, 0, a * c])}, puis les x (${formatPoly([0, a * e])} et ${formatPoly([0, b * c])}), puis ${formatPoly([b * e])}. Total : ${formatPoly(value)}.`,
  );
}

function factorisation(d: Difficulty, rand: Rand): Question {
  if (d === 1) {
    const k = between(rand, 2, 9);
    const [a, b] = coprime(rand, 5, 9);
    return factor(mulPoly([k], [b, a]), `${k}${bin(a, b)}`, `${k} divise les deux termes : on le met en facteur.`);
  }
  if (d === 2) {
    const k = between(rand, 1, 5);
    const [a, b] = coprime(rand, 5, 9);
    const common = formatPoly([0, k]);
    return factor(mulPoly([0, k], [b, a]), `${common}${bin(a, b)}`, `${common} est commun aux deux termes : on le met en facteur.`);
  }
  const p = nonZero(rand, 9);
  let q = nonZero(rand, 9);
  // Des racines opposées relèvent des identités remarquables.
  if (q === -p) q = p;
  return factor(mulPoly([p, 1], [q, 1]), `${bin(1, p)}${bin(1, q)}`, `On cherche deux nombres de somme ${formatPoly([p + q])} et de produit ${formatPoly([p * q])} : ${formatPoly([p])} et ${formatPoly([q])}.`);
}

function identites(d: Difficulty, rand: Rand): Question {
  const kind = between(rand, 0, 2);
  const [a, drawn] = d === 1 ? [1, between(rand, 1, 10)] : coprime(rand, 5, 9);
  const b = Math.abs(drawn) * (kind === 1 ? -1 : 1);
  const prompt = kind === 2 ? `${bin(a, -b)}${bin(a, b)}` : `${bin(a, b)}²`;
  const value = kind === 2 ? mulPoly([-b, a], [b, a]) : mulPoly([b, a], [b, a]);
  const rule = ["(a + b)² = a² + 2ab + b²", "(a − b)² = a² − 2ab + b²", "(a − b)(a + b) = a² − b²"][kind];
  const how = `${rule}, avec a = ${formatPoly([0, a])} et b = ${Math.abs(b)}.`;
  return d === 3 ? factor(value, prompt, how) : expand(prompt, value, how);
}

const MAKERS: Record<Theme, (d: Difficulty, rand: Rand) => Question> = { developpement, factorisation, identites };

export const algebraQuestion = (theme: Theme, d: Difficulty, rand: Rand) => MAKERS[theme](d, rand);
