import { superscript } from "./numbers";
import { between, num, pick, wrap, type Difficulty, type Question, type Rand } from "./base";

type Theme = "addition" | "soustraction" | "multiplication" | "division" | "puissances" | "equations";

const calc = (prompt: string, value: number, explanation: string): Question => ({ ask: "Calcule", prompt, value, solution: num(value), explanation, kind: "number" });
const equation = (prompt: string, x: number, explanation: string): Question => ({ ask: "Trouve x", prompt, value: x, solution: `x = ${num(x)}`, explanation, kind: "number" });

/** « ax + b » avec le bon signe. */
const affine = (a: number, b: number) => `${a === 1 ? "" : a === -1 ? "−" : num(a)}x${b ? ` ${b < 0 ? "−" : "+"} ${Math.abs(b)}` : ""}`;

function addition(d: Difficulty, rand: Rand): Question {
  const [min, max] = d === 1 ? [1, 10] : d === 2 ? [11, 99] : [101, 899];
  const a = between(rand, min, max), b = between(rand, min, max);
  const round = Math.floor(b / 10) * 10;
  const how = round && b % 10 ? `Ajoute d'abord ${round}, puis ${b % 10} : ${a} + ${round} = ${a + round}, puis ${a + round} + ${b % 10} = ${a + b}.` : `${a} + ${b} = ${a + b}.`;
  return calc(`${a} + ${b}`, a + b, how);
}

function soustraction(d: Difficulty, rand: Rand): Question {
  const [min, max] = d === 1 ? [1, 20] : d === 2 ? [11, 99] : [101, 999];
  let a = between(rand, min, max), b = between(rand, min, max);
  // Les résultats négatifs n'apparaissent qu'au niveau difficile.
  if (d < 3 && b > a) [a, b] = [b, a];
  const how = b > a
    ? `${b} est plus grand que ${a} : le résultat est négatif, c'est l'opposé de ${b} − ${a} = ${b - a}.`
    : `Vérifie en ajoutant : ${a - b} + ${b} = ${a}.`;
  return calc(`${a} − ${b}`, a - b, how);
}

function factorsFor(d: Difficulty, rand: Rand): [number, number] {
  if (d === 1) return [between(rand, 2, 5), between(rand, 2, 10)];
  if (d === 2) return [between(rand, 3, 10), between(rand, 4, 12)];
  return [between(rand, 12, 49), between(rand, 3, 12)];
}

function multiplication(d: Difficulty, rand: Rand): Question {
  const [a, b] = factorsFor(d, rand);
  const tens = Math.floor(a / 10) * 10;
  const how = tens && a % 10
    ? `Décompose ${a} = ${tens} + ${a % 10} : ${tens} × ${b} = ${tens * b} et ${a % 10} × ${b} = ${(a % 10) * b}, soit ${a * b}.`
    : `${a} × ${b} = ${a * b}. C'est la table de ${a}.`;
  return calc(`${a} × ${b}`, a * b, how);
}

function division(d: Difficulty, rand: Rand): Question {
  const [q, b] = factorsFor(d, rand);
  return calc(`${q * b} ÷ ${b}`, q, `On cherche le nombre qui, multiplié par ${b}, donne ${q * b} : ${q} × ${b} = ${q * b}.`);
}

const power = (base: number, e: number, prompt = `${wrap(base)}${superscript(e)}`) =>
  calc(prompt, base ** e, `${prompt} = ${Array.from({ length: e }, () => wrap(base)).join(" × ")} = ${num(base ** e)}.`);

function puissances(d: Difficulty, rand: Rand): Question {
  if (d === 1) return rand() < 0.75 ? power(between(rand, 2, 12), 2) : power(between(rand, 2, 5), 3);
  if (d === 2) {
    const kind = between(rand, 0, 3);
    if (kind === 0) return power(between(rand, 11, 20), 2);
    if (kind === 1) return power(between(rand, 4, 10), 3);
    if (kind === 2) return power(2, between(rand, 3, 8));
    return power(10, between(rand, 2, 6));
  }
  const kind = between(rand, 0, 3);
  if (kind === 0) return power(-between(rand, 2, 5), pick(rand, [2, 3]));
  if (kind === 1) {
    const a = between(rand, 2, 12);
    return calc(`−${a}²`, -a * a, `Sans parenthèses, le carré ne porte que sur ${a} : −${a}² = −(${a} × ${a}) = −${a * a}.`);
  }
  const base = pick(rand, [2, 3, 5]), m = between(rand, 1, 3), n = between(rand, 1, 2);
  if (kind === 2) return calc(`${base}${superscript(m)} × ${base}${superscript(n)}`, base ** (m + n), `On ajoute les exposants : ${base}${superscript(m + n)} = ${base ** (m + n)}.`);
  return calc(`${base}${superscript(m + n)} ÷ ${base}${superscript(n)}`, base ** m, `On soustrait les exposants : ${base}${superscript(m)} = ${base ** m}.`);
}

function equations(d: Difficulty, rand: Rand): Question {
  if (d === 1) {
    const x = between(rand, 1, 12), a = between(rand, 2, 12);
    return rand() < 0.5
      ? equation(`x + ${a} = ${x + a}`, x, `On retranche ${a} des deux côtés : x = ${x + a} − ${a} = ${x}.`)
      : equation(`${a}x = ${a * x}`, x, `On divise les deux côtés par ${a} : x = ${a * x} ÷ ${a} = ${x}.`);
  }
  const x = between(rand, -10, 10), a = between(rand, 2, 9), b = between(rand, -15, 15) || 3;
  if (d === 2) {
    const c = a * x + b;
    return equation(`${affine(a, b)} = ${num(c)}`, x, `${a}x = ${num(c)} ${b < 0 ? "+" : "−"} ${Math.abs(b)} = ${num(c - b)}, puis x = ${num(c - b)} ÷ ${a} = ${num(x)}.`);
  }
  let c = between(rand, -6, 8);
  if (c === a || c === 0) c = a + 2;
  const e = a * x + b - c * x;
  return equation(
    `${affine(a, b)} = ${e === 0 ? affine(c, 0) : affine(c, e)}`,
    x,
    `On rassemble les x à gauche et les nombres à droite : ${affine(a - c, 0)} = ${num(e - b)}, donc x = ${num(x)}.`,
  );
}

const MAKERS: Record<Theme, (d: Difficulty, rand: Rand) => Question> = { addition, soustraction, multiplication, division, puissances, equations };

export const numericQuestion = (theme: Theme, d: Difficulty, rand: Rand) => MAKERS[theme](d, rand);
