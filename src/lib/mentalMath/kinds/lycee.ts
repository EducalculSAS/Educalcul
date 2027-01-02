import { between, calc, num, wrap, type Kind, type Rand } from "../base";
import { formatPoly } from "../polynomial";

const nonZero = (rand: Rand, max: number) => between(rand, 1, max) * (rand() < 0.5 ? -1 : 1);

/** Second degré, suites, dérivées, primitives, dénombrement. */
export const LYCEE = {
  discriminant: {
    label: (_, max) => `Discriminant (coefficients jusqu'à ${max})`,
    range: [2, 12],
    make: (_, max, rand) => {
      const a = nonZero(rand, 3), b = nonZero(rand, max), c = nonZero(rand, max);
      const d = b * b - 4 * a * c;
      return calc(formatPoly([c, b, a]), d, `Δ = b² − 4ac = ${wrap(b)}² − 4 × ${wrap(a)} × ${wrap(c)} = ${num(d)}.`, "Calcule le discriminant Δ");
    },
  },
  arithmetic: {
    label: (_, max) => `Suites arithmétiques (rang jusqu'à ${max})`,
    range: [3, 50],
    make: (min, max, rand) => {
      const u0 = between(rand, -10, 10), r = nonZero(rand, 9), n = between(rand, min, max);
      return calc(`u₀ = ${num(u0)}, raison ${num(r)}. u(${n}) = ?`, u0 + n * r, `u(n) = u₀ + n × r = ${num(u0)} + ${n} × ${wrap(r)} = ${num(u0 + n * r)}.`, "Suite arithmétique");
    },
  },
  geometric: {
    label: (_, max) => `Suites géométriques (rang jusqu'à ${max})`,
    range: [2, 6],
    make: (min, max, rand) => {
      const u0 = between(rand, 1, 5), q = between(rand, 2, 3), n = between(rand, min, max);
      return calc(`u₀ = ${u0}, raison ${q}. u(${n}) = ?`, u0 * q ** n, `u(n) = u₀ × qⁿ = ${u0} × ${q ** n} = ${u0 * q ** n}.`, "Suite géométrique");
    },
  },
  derivative: {
    label: (_, max) => `Dériver un polynôme (coefficients jusqu'à ${max})`,
    range: [2, 12],
    make: (_, max, rand) => {
      const a = nonZero(rand, max), b = nonZero(rand, max), c = nonZero(rand, max);
      const value = [b, 2 * a];
      return { ask: "Dérive", prompt: `f(x) = ${formatPoly([c, b, a])}`, value, solution: formatPoly(value), explanation: "La dérivée de ax² est 2ax, celle de bx est b, celle d'une constante est 0.", kind: "expand" };
    },
  },
  primitive: {
    label: (_, max) => `Primitive d'un polynôme (coefficients jusqu'à ${max})`,
    range: [2, 9],
    make: (_, max, rand) => {
      const a = nonZero(rand, max), b = nonZero(rand, max);
      const value = [0, b, a];
      return { ask: "Primitive F de f, avec F(0) = 0", prompt: `f(x) = ${formatPoly([b, 2 * a])}`, value, solution: formatPoly(value), explanation: "Une primitive de 2ax est ax², une primitive de b est bx.", kind: "expand" };
    },
  },
  binomial: {
    label: (_, max) => `Combinaisons « k parmi n » (n jusqu'à ${max})`,
    range: [4, 12],
    make: (min, max, rand) => {
      const n = between(rand, min, max), k = between(rand, 2, n - 2);
      const value = Array.from({ length: k }).reduce<number>((acc, _, i) => (acc * (n - i)) / (i + 1), 1);
      return calc(`${k} parmi ${n}`, value, `On choisit ${k} éléments parmi ${n}, sans ordre : ${n}! ÷ (${k}! × ${n - k}!) = ${value}.`);
    },
  },
} satisfies Record<string, Kind>;
