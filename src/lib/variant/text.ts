/** Énoncé → squelette : le texte sans balises, chaque formule, calcul ou nombre remplacé par « ⟦0⟧ », « ⟦1⟧ »… */
import { NUMBER_SOURCE, rewrite, type Mapping } from "./literals";

export interface Skeleton { text: string; maths: string[] }

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&#39;": "'", "&rsquo;": "'", "&apos;": "'", "&quot;": '"', "&lt;": "<", "&gt;": ">", "&amp;": "&", "&times;": "×" };

export const plain = (html: unknown) =>
  String(html ?? "")
    .replace(/<\/?(?:p|br|strong|em|b|i|span|u)\b[^>]*>/gi, " ")
    .replace(/&[a-z#0-9]+;/gi, (e) => ENTITIES[e] ?? e)
    .replace(/’/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/** Calcul écrit sans dollars : « 38 + 19 », « 3 x 4 ». */
const N = String.raw`\d+(?:[ \u00a0\u202f]\d{3}(?!\d))*(?:,\d+)?`;
const RUN = new RegExp(String.raw`(?<![\w,])${N}(?:(?:\s*(?:[+×÷*=<>])\s*| - | − | x | : )(?:\(\s*${N}\s*\)|${N}))+`, "g");

/** Met la formule d'un texte entre dollars pour l'affichage d'une explication. */
export const paragraph = (math: string) => `<p>$${math}$.</p>`;

/** Comme `skeleton`, mais les nombres restés dans le texte deviennent aussi des emplacements, dans l'ordre. */
export function numbered(html: unknown): Skeleton | null {
  const text = plain(html).replace(/\[\.\.\.\]|\{\{1\}\}/g, "[?]");
  if (/```|\{\{|`|<[a-z/!]/i.test(text)) return null;
  const maths: string[] = [];
  const pattern = new RegExp(`\\$([^$]+)\\$|${RUN.source}|(?<![\\p{L}\\d])${NUMBER_SOURCE}`, "gu");
  const out = text.replace(pattern, (m, inside: string | undefined) => `⟦${maths.push((inside ?? m).trim()) - 1}⟧`);
  return { text: out, maths };
}

/** Réécrit les nombres d'un HTML sans toucher aux balises ni aux entités (« &#39; »). */
export function rewriteHtml(html: string, map: Mapping): string {
  return html.split(/(&#?\w+;|<[^>]*>)/).map((part, i) => (i % 2 ? part : rewrite(part, map))).join("");
}
