/**
 * Exercices de primaire générés en code : les listes de calculs (« 12 + 8 = »), les doubles, et les nombres
 * à écrire en lettres ou en chiffres. Un modèle de langage s'y trompe (« $7 + {{1}}$ ») ; un programme non.
 */

type Rng = () => number;
const randInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

/* ------------------------------------------------------------------ */
/*  Listes de calculs                                                  */
/* ------------------------------------------------------------------ */

type ArithOp = "+" | "-" | "×" | "÷";
export interface ArithItem {
  a: number;
  op: ArithOp;
  b: number;
}

/** « 12 + 8 », « $24 \times 6$ », « 15 - 7 = » : un calcul simple entre deux entiers de 3 chiffres au plus. */
export function parseArithmeticItem(text: string): ArithItem | null {
  const m = /^\s*\$?\s*(\d{1,3})\s*([+\-−×x*÷:/]|\\times|\\div)\s*(\d{1,3})\s*(?:=\s*[_.…▢\s]*)?\$?\s*$/i.exec(text);
  if (!m) return null;
  const raw = m[2].toLowerCase();
  const op: ArithOp = raw === "+" ? "+" : raw === "-" || raw === "−" ? "-" : raw === "÷" || raw === ":" || raw === "/" || raw === "\\div" ? "÷" : "×";
  return { a: Number(m[1]), op, b: Number(m[3]) };
}

export const arithmeticResult = ({ a, op, b }: ArithItem): number =>
  op === "+" ? a + b : op === "-" ? a - b : op === "×" ? a * b : a / b;

/** Nouveaux calculs de même famille que ceux de la source (mêmes opérations, ordres de grandeur voisins), tous différents. */
export function makeArithmeticVariants(sources: ArithItem[], count: number, rng: Rng = Math.random): ArithItem[] {
  const out: ArithItem[] = [];
  const seen = new Set(sources.map((s) => `${s.a}${s.op}${s.b}`));
  for (let k = 0; k < count; k++) {
    const src = sources[k % sources.length];
    let made: ArithItem | null = null;
    for (let attempt = 0; attempt < 40 && !made; attempt++) {
      let a = src.a;
      let b = src.b;
      if (src.op === "+") {
        if (src.a === src.b) {
          a = randInt(rng, 1, Math.max(10, src.a + 6));
          b = a; // un double
        } else {
          a = randInt(rng, Math.max(1, src.a - 5), src.a + 9);
          b = randInt(rng, Math.max(1, src.b - 5), src.b + 9);
          if (a + b > Math.max(20, (src.a + src.b) * 1.5 + 3)) continue;
        }
      } else if (src.op === "-") {
        a = randInt(rng, Math.max(2, src.a - 6), src.a + 9);
        b = randInt(rng, 1, Math.min(a, src.b + 6));
      } else if (src.op === "×") {
        a = randInt(rng, 2, Math.min(12, Math.max(src.a, src.b) + 2));
        b = randInt(rng, 2, Math.min(12, Math.min(src.a, src.b) + 3));
      } else {
        b = randInt(rng, 2, 9);
        a = b * randInt(rng, 2, 9);
      }
      const key = `${a}${src.op}${b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      made = { a, op: src.op, b };
    }
    if (made) out.push(made);
  }
  return out;
}

export function arithmeticStatement({ a, op, b }: ArithItem): string {
  return `$${a} ${op === "×" ? "\\times" : op === "÷" ? "\\div" : op} ${b} =$`;
}

export function arithmeticExplanation(item: ArithItem): string {
  const r = arithmeticResult(item);
  if (item.op === "+" && item.a === item.b) return `Le double de ${item.a} est ${item.a} + ${item.a} = ${r}.`;
  return `On calcule ${item.a} ${item.op} ${item.b} = ${r}.`;
}
