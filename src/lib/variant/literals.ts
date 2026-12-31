/** Les nombres écrits dans un texte, avec leur écriture (virgule, groupes de milliers) pour les réécrire pareil. */
import { decimalsOf, rat, type Rat } from "./rational";

export interface Literal { start: number; end: number; value: Rat; decimals: number; comma: string; group: string }

const GROUP = String.raw`(?:\\[,; ]|~|[ \u00a0\u202f])`;
export const NUMBER_SOURCE = String.raw`(?:\d{1,3}(?:${GROUP}+\d{3})+(?!\d)|\d+)(?:(?:\{,\}|,(?=\d)|\.(?=\d))\d+)?`;

export function readLiteral(text: string, start = 0): Literal {
  const comma = /\{,\}|,|\./.exec(text.replace(new RegExp(GROUP, "g"), ""))?.[0] ?? "";
  const group = new RegExp(`\\d(${GROUP}+)\\d{3}`).exec(text)?.[1] ?? "";
  const plain = text.replace(new RegExp(GROUP, "g"), "").replace("{,}", ".").replace(",", ".");
  const [whole, after = ""] = plain.split(".");
  return { start, end: start + text.length, value: rat(BigInt(whole + after), BigInt(10) ** BigInt(after.length)), decimals: after.length, comma, group };
}

export const literalsOf = (text: string): Literal[] => [...text.matchAll(new RegExp(NUMBER_SOURCE, "g"))].map((m) => readLiteral(m[0], m.index));

export const keyOf = (value: Rat) => `${value.n}/${value.d}`;
/** Ancienne valeur → nouvelle. Les valeurs absentes restent telles quelles. */
export type Mapping = Map<string, Rat>;
export const mapped = (map: Mapping, value: Rat) => map.get(keyOf(value)) ?? value;

/** Écrit un nombre positif ou nul comme le modèle ; null s'il n'a pas d'écriture décimale finie. */
export function writeNumber(value: Rat, like: { comma?: string; group?: string; inMath?: boolean } = {}): string | null {
  const k = decimalsOf(value);
  if (k === null || value.n < BigInt(0)) return null;
  const digits = String((value.n * BigInt(10) ** BigInt(k)) / value.d).padStart(k + 1, "0");
  const whole = digits.slice(0, digits.length - k);
  const group = like.group || (whole.length > 4 ? (like.inMath ? "\\," : " ") : "");
  const grouped = group ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, () => group) : whole;
  return k ? `${grouped}${like.comma || (like.inMath ? "{,}" : ",")}${digits.slice(-k)}` : grouped;
}

/** Remplace dans le texte chaque nombre présent dans la correspondance. */
export function rewrite(text: string, map: Mapping, literals: Literal[] = literalsOf(text)): string {
  let out = "";
  let last = 0;
  for (const l of literals) {
    const next = map.get(keyOf(l.value));
    if (!next) continue;
    const written = writeNumber(next, l);
    if (written === null) throw new Error("écriture impossible");
    out += text.slice(last, l.start) + written;
    last = l.end;
  }
  return out + text.slice(last);
}
