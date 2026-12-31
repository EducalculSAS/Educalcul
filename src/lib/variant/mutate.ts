/** Tirage de nouveaux nombres à partir d'une graine : le même identifiant redonne toujours la même variante. */
import { keyOf, type Literal, type Mapping } from "./literals";
import { cmp, rat } from "./rational";

export function seeded(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Nombres qui font la nature de la question (0, 1, puissances de dix) : jamais changés. */
const structural = (digits: bigint, decimals: number) => decimals === 0 && (digits === BigInt(0) || /^10*$/.test(String(digits)));

/** Même nombre de chiffres, de décimales et de zéros finaux que l'original. */
function draw(lit: Literal, random: () => number) {
  const scale = BigInt(10) ** BigInt(lit.decimals);
  const digits = (lit.value.n * scale) / lit.value.d;
  if (structural(digits, lit.decimals) || digits >= BigInt(10) ** BigInt(9)) return lit.value;
  let core = Number(digits);
  let zeros = 1;
  while (core % 10 === 0) { core /= 10; zeros *= 10; }
  const length = String(core).length;
  // Du même ordre que l'original : entre la moitié et le double.
  const [low, high] = length === 1 ? [2, 9] : [Math.max(10 ** (length - 1), Math.ceil(core / 2)), Math.min(10 ** length - 1, core * 2)];
  const step = length > 1 && core % 5 === 0 ? 5 : 1;
  let next = 0;
  do next = low + Math.floor(random() * (high - low + 1));
  while (next % 10 === 0 || next % step !== 0);
  return rat(BigInt(next * zeros), scale);
}

/**
 * Une correspondance pour tous les nombres d'une question : deux égaux le restent, deux différents le restent, et
 * l'ordre est conservé (une longueur reste plus grande que la largeur). Null si le tirage ne convient pas.
 */
export function drawMapping(literals: Literal[], keep: Literal[], random: () => number): Mapping | null {
  const kept = new Set(keep.map((l) => keyOf(l.value)));
  const distinct = [...new Map(literals.map((l) => [keyOf(l.value), l])).values()].sort((a, b) => cmp(a.value, b.value));
  const next = distinct.map((l) => (kept.has(keyOf(l.value)) ? l.value : draw(l, random)));
  if (next.some((v, i) => i > 0 && cmp(next[i - 1], v) >= 0)) return null;
  const map: Mapping = new Map();
  distinct.forEach((l, i) => { if (keyOf(next[i]) !== keyOf(l.value)) map.set(keyOf(l.value), next[i]); });
  return map.size ? map : null;
}
