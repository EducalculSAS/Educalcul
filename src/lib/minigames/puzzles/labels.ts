import { between, type Rand } from "./random";

export type Band = "primaire" | "college" | "lycee";

const POWERS: Record<number, string> = { 4: "2²", 8: "2³", 9: "3²", 16: "4²", 25: "5²", 27: "3³", 32: "2⁵", 36: "6²", 49: "7²", 64: "4³" };

/** Un nombre écrit comme un calcul du niveau de l'élève : c'est la part « maths » des grilles. */
export function label(value: number, band: Band, rand: Rand): string {
  const forms: string[] = [];
  const a = between(rand, 1, Math.max(1, value - 1));
  if (value > 1) forms.push(`${a}+${value - a}`);
  const b = between(rand, 1, 9);
  forms.push(`${value + b}−${b}`);
  if (band !== "primaire") {
    for (let d = 2; d * d <= value; d++) if (value % d === 0) forms.push(`${d}×${value / d}`);
    // Division de tête seulement : petit diviseur, petit nombre.
    const d = between(rand, 2, 5);
    if (value <= 12) forms.push(`${value * d}÷${d}`);
    if (POWERS[value]) forms.push(POWERS[value], POWERS[value]);
    if (value <= 12) forms.push(`√${value * value}`);
  }
  if (band === "lycee") forms.push(`|−${value}|`, `√${value * value}`);
  return forms[between(rand, 0, forms.length - 1)];
}
