/** Fractions exactes : une réponse régénérée ne doit dépendre d'aucun arrondi. */
export interface Rat { n: bigint; d: bigint }

const gcd = (a: bigint, b: bigint): bigint => (b ? gcd(b, a % b) : a < BigInt(0) ? -a : a);

export function rat(n: bigint, d: bigint = BigInt(1)): Rat {
  if (d === BigInt(0)) throw new Error("division par zéro");
  const g = gcd(n, d) * (d < BigInt(0) ? -BigInt(1) : BigInt(1));
  return { n: n / g, d: d / g };
}

export const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const neg = (a: Rat) => rat(-a.n, a.d);
export const sub = (a: Rat, b: Rat) => add(a, neg(b));
export const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
export const div = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n);
export const eq = (a: Rat, b: Rat) => a.n === b.n && a.d === b.d;
export const cmp = (a: Rat, b: Rat) => { const x = a.n * b.d - b.n * a.d; return x < BigInt(0) ? -1 : x > BigInt(0) ? 1 : 0; };
export const sign = (a: Rat) => (a.n < BigInt(0) ? -1 : a.n > BigInt(0) ? 1 : 0);
export const isInt = (a: Rat) => a.d === BigInt(1);
export const toNumber = (a: Rat) => Number(a.n) / Number(a.d);
export const ONE = rat(BigInt(1));
export const ZERO = rat(BigInt(0));

export function pow(a: Rat, b: Rat): Rat {
  if (!isInt(b) || b.n < -BigInt(12) || b.n > BigInt(12)) throw new Error("exposant non géré");
  const e = b.n < BigInt(0) ? -b.n : b.n;
  const r = rat(a.n ** e, a.d ** e);
  return b.n < BigInt(0) ? div(ONE, r) : r;
}

/** Nombre de décimales de l'écriture décimale, ou null si elle ne s'arrête pas. */
export function decimalsOf(a: Rat): number | null {
  for (let k = 0; k <= 8; k++) if ((BigInt(10) ** BigInt(k)) % a.d === BigInt(0)) return k;
  return null;
}
