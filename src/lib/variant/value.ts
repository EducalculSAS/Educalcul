/** Une réponse ou un choix qui est « un nombre », avec ce qui l'entoure (dollars, « x = », unité). */
import { NUMBER_SOURCE, readLiteral, writeNumber, type Literal } from "./literals";
import { decimalsOf, div, neg, rat, type Rat } from "./rational";

const UNIT = String.raw`(?:€|euros?|\\%|%|cm²|cm³|cm|mm²|mm|m²|m³|km\/h|km|m|dm³|dm|kg|g|mL|cL|L|min|s|h|°)`;
const BODY = String.raw`(?<sign>[-−]\s*)?(?:\\(?<cmd>[dt]?frac)\{(?<fsign>[-−])?(?<fn>\d+)\}\{(?<fd>\d+)\}|(?<sn>\d+)\s*\/\s*(?<sd>\d+)|(?<num>${NUMBER_SOURCE}))`;
const VALUE = new RegExp(String.raw`^(?<head>\$?\s*(?:[A-Za-z](?:\([a-z0-9]\))?\s*=\s*)?)${BODY}(?<tail>\s*\$?(?:\s*(?:\\text\{\s*)?${UNIT}\}?)?\s*\$?\.?)$`);

export interface Value { value: Rat; unit: string; write: (next: Rat) => string | null }

export function parseValue(raw: unknown): Value | null {
  const text = String(raw ?? "").trim();
  const g = VALUE.exec(text)?.groups;
  if (!g) return null;
  const fraction = g.fn !== undefined || g.sn !== undefined;
  const lit: Literal | null = g.num !== undefined ? readLiteral(g.num) : null;
  let value: Rat;
  if (lit) value = lit.value;
  else {
    const [n, d] = [BigInt(g.fn ?? g.sn), BigInt(g.fd ?? g.sd)];
    if (!d) return null;
    value = div(rat(n), rat(d));
    // Une fraction non simplifiée est demandée exprès sous cette forme : on n'y touche pas.
    if (value.d !== d) return null;
  }
  if (g.sign || g.fsign) value = neg(value);
  const inMath = g.head.includes("$");
  const minus = (g.sign || g.fsign)?.trim() || "-";
  return {
    value,
    unit: g.tail.replace(/[$\s.]|\\text\{|\}/g, ""),
    write: (next) => {
      const positive = next.n < BigInt(0) ? neg(next) : next;
      let body: string | null;
      if (fraction) {
        if (positive.d === BigInt(1)) return null;
        body = g.sn !== undefined ? `${positive.n}/${positive.d}` : `\\${g.cmd}{${positive.n}}{${positive.d}}`;
      } else {
        // Jamais plus de décimales qu'à l'origine (un entier reste entier).
        const k = decimalsOf(positive);
        if (k === null || k > Math.max(lit!.decimals, 0)) return null;
        body = writeNumber(positive, { comma: lit!.comma, group: lit!.group, inMath });
      }
      return body === null ? null : `${g.head}${next.n < BigInt(0) ? minus : ""}${body}${g.tail}`;
    },
  };
}
