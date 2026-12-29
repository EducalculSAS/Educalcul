import type { FigTone } from "@/lib/figures/types";

/**
 * Briques SVG communes à toutes les figures. Les couleurs passent par des classes (`ef-s-ink`, `ef-f-accent`…) que la
 * feuille de style du site traduit selon le thème clair ou sombre ; l'attribut de couleur écrit à côté n'est qu'un repli
 * pour un affichage hors du site (PDF, e-mail).
 */

export const PALETTE: Record<FigTone, string> = {
  ink: "#0f1e3a",
  accent: "#c5a148",
  blue: "#3a66a8",
  green: "#3f7d58",
  red: "#b5473c",
  gray: "#94a3b8",
};

/** Ordre des couleurs pour les séries et les secteurs. */
export const SERIES: FigTone[] = ["accent", "ink", "blue", "green", "red", "gray"];

export const n = (v: number) => String(Math.round(v * 100) / 100);

export function esc(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Petits raccourcis d'écriture dans les étiquettes : x^2 → x², racine, symboles. */
export function pretty(text: string): string {
  return text
    .replace(/\^2\b/g, "²").replace(/\^3\b/g, "³")
    .replace(/\\?sqrt\(([^)]*)\)/g, "√$1")
    .replace(/\\pi\b/g, "π").replace(/\\alpha\b/g, "α").replace(/\\beta\b/g, "β").replace(/\\theta\b/g, "θ")
    .replace(/\\times/g, "×").replace(/\\div/g, "÷").replace(/<=/g, "≤").replace(/>=/g, "≥")
    .replace(/\$/g, "")
    // A' → A′ (prime), sans toucher aux apostrophes du texte (« l'aire »).
    .replace(/\b([A-Z][0-9]?)('{1,3})(?![a-zà-ÿ])/g, (_m, l: string, q: string) => l + "′".repeat(q.length));
}

const VARIABLE = /(?<!\p{L})(?:[A-Za-zα-ω]|[A-Z]{2,3})(?![\p{L}'’])/gu;

/** Écrit les variables comme en LaTeX (italique) ; les mots, les unités et les nombres restent droits. */
export function italicVariables(label: string): string {
  const hasWords = /\p{Ll}{2}|\p{Lu}\p{Ll}/u.test(label);
  return label.replace(VARIABLE, (name, at: number) => {
    const before = label.slice(0, at);
    const unit = /^[mghlLs]$/.test(name) && (/\d\s?$/.test(before) || (/(^|\s)\($/.test(before) && label[at + 1] === ")"));
    const word = hasWords && (name.length > 1 || name === "a" || name === "y");
    return unit || word || before.endsWith("°") || before.endsWith("&") ? name : `<tspan class="ef-var">${name}</tspan>`;
  });
}

/** Encombrement approximatif d'un texte (police du site, chiffres et capitales). */
export function textSize(t: string, size: number): { w: number; h: number } {
  const chars = [...t].length;
  return { w: Math.max(size * 0.7, chars * size * 0.6), h: size * 1.15 };
}

/** Taille de police pour qu'un texte tienne dans `room` pixels (jamais illisible : 8 au minimum). */
export const fitSize = (t: string, room: number, size: number) => Math.max(8, Math.min(size, (size * room) / textSize(t, size).w));

/** Coupe un texte en deux lignes au plus, à l'espace le plus proche du milieu, s'il ne tient pas dans `room`. */
export function twoLines(t: string, room: number, size: number): string[] {
  if (textSize(t, size).w <= room) return [t];
  const spaces = [...t.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2));
  return spaces.length ? [t.slice(0, spaces[0]), t.slice(spaces[0] + 1)] : [t];
}

/** Agrandit le cadre du dessin pour qu'aucun texte ne soit coupé au bord, quelle que soit la figure. */
export function fitFrame(svg: string): string {
  const box = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/);
  if (!box) return svg;
  const [x, y, w, h] = box.slice(1).map(Number);
  let left = x, top = y, right = x + w, bottom = y + h;
  const margin = 10;
  for (const [, tx, ty, size, anchor, content] of svg.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"[^>]*?font-size="([\d.]+)"[^>]*?text-anchor="(\w+)"[^>]*>([\s\S]*?)<\/text>/g)) {
    const t = textSize(content.replace(/<[^>]+>/g, "").replace(/&\w+;/g, "&"), Number(size));
    const x0 = Number(tx) - (anchor === "end" ? t.w : anchor === "middle" ? t.w / 2 : 0);
    // Seul un texte qui sort du cadre l'agrandit : les autres figures ne changent pas.
    if (x0 < x + 2) left = Math.min(left, x0 - margin);
    if (x0 + t.w > x + w - 2) right = Math.max(right, x0 + t.w + margin);
    if (Number(ty) - t.h / 2 < y + 1) top = Math.min(top, Number(ty) - t.h / 2 - margin);
    if (Number(ty) + t.h / 2 > y + h - 1) bottom = Math.max(bottom, Number(ty) + t.h / 2 + margin);
  }
  if (left === x && top === y && right === x + w && bottom === y + h) return svg;
  const frame = [left, top, right - left, bottom - top].map(n);
  return svg
    .replace(box[0], `viewBox="${frame.join(" ")}"`)
    .replace(/(<rect class="ef-paper") x="[^"]*" y="[^"]*" width="[^"]*" height="[^"]*"/, `$1 x="${frame[0]}" y="${frame[1]}" width="${frame[2]}" height="${frame[3]}"`);
}

export const stroke = (tone: FigTone = "ink", width = 1.8, extra = "") =>
  `class="ef-s-${tone}${extra ? " " + extra : ""}" stroke="${PALETTE[tone]}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;

export const fill = (tone: FigTone = "ink", opacity = 1) =>
  `class="ef-f-${tone}" fill="${PALETTE[tone]}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ""}`;

export const DASH = `stroke-dasharray="6 5"`;

export function text(x: number, y: number, content: string, opts: { tone?: FigTone; size?: number; anchor?: "start" | "middle" | "end"; weight?: number; italic?: boolean; halo?: boolean } = {}): string {
  const tone = opts.tone ?? "ink";
  return `<text x="${n(x)}" y="${n(y)}" class="ef-text ef-t-${tone}${opts.halo === false ? "" : " ef-halo"}" fill="${PALETTE[tone]}" font-size="${opts.size ?? 13}" font-weight="${opts.weight ?? 600}" text-anchor="${opts.anchor ?? "middle"}" dominant-baseline="central"${opts.italic ? ' font-style="italic"' : ""}>${italicVariables(esc(pretty(content)))}</text>`;
}

export function line(x1: number, y1: number, x2: number, y2: number, tone: FigTone = "ink", width = 1.8, dashed = false): string {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ${stroke(tone, width)}${dashed ? " " + DASH : ""}/>`;
}

/** Pointe de flèche dessinée (pas de <marker> : plusieurs figures sur une page partageraient les mêmes identifiants). */
export function arrowHead(x: number, y: number, fromX: number, fromY: number, tone: FigTone = "ink", size = 9): string {
  const a = Math.atan2(y - fromY, x - fromX);
  const p1 = [x - size * Math.cos(a - 0.4), y - size * Math.sin(a - 0.4)];
  const p2 = [x - size * Math.cos(a + 0.4), y - size * Math.sin(a + 0.4)];
  return `<polygon points="${n(x)},${n(y)} ${n(p1[0])},${n(p1[1])} ${n(p2[0])},${n(p2[1])}" ${fill(tone)}/>`;
}

export function dot(x: number, y: number, tone: FigTone = "ink", r = 3.2): string {
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" ${fill(tone)} class="ef-f-${tone} ef-dot"/>`;
}

/** Ouvre la figure : fond « papier », bord arrondi géré par la feuille de style. */
export function open(width: number, height: number, alt: string): string {
  return `<svg class="ef-svg" viewBox="0 0 ${n(width)} ${n(height)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(alt)}"><rect class="ef-paper" x="0" y="0" width="${n(width)}" height="${n(height)}" rx="14" fill="#ffffff"/>`;
}

export const close = () => "</svg>";

/** Pas « rond » (1, 2, 5, 10…) pour environ `target` graduations. */
export function niceStep(range: number, target = 8): number {
  if (!Number.isFinite(range) || range <= 0) return 1;
  const raw = range / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  return (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
}

export function fmt(v: number): string {
  const r = Math.round(v * 1000) / 1000;
  return String(Object.is(r, -0) ? 0 : r).replace(".", ",");
}

/** Empreinte courte et stable d'une figure (identifiants SVG uniques par figure). */
export function hash(input: string): string {
  let h = 5381;
  for (let i = 0; i < input.length; i++) h = ((h << 5) + h + input.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
