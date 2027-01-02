export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

/** Facteurs premiers dans l'ordre : 60 → [[2, 2], [3, 1], [5, 1]]. */
export function primeFactors(n: number): [prime: number, exponent: number][] {
  const out: [number, number][] = [];
  for (let d = 2, rest = n; rest > 1; d++) {
    if (d * d > rest) d = rest;
    let e = 0;
    while (rest % d === 0) { rest /= d; e++; }
    if (e) out.push([d, e]);
  }
  return out;
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const superscript = (n: number) => String(n).split("").map((c) => SUPERSCRIPTS[Number(c)]).join("");

export function factorizationText(n: number): string {
  return primeFactors(n).map(([p, e]) => (e > 1 ? `${p}${superscript(e)}` : `${p}`)).join(" × ");
}

export const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
export const primesUpTo = (max: number) => range(2, max).filter(isPrime);
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

/** Saisie la plus grande acceptée par le testeur : au-delà, la division successive deviendrait lente. */
export const PRIME_TEST_MAX = 1_000_000_000;
