/** Passage des écritures du calcul mental (« 3² × (−4) », « Le double de 12 ») au LaTeX. */

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "ⁿ": "n" };

/** Une écriture entière (question, réponse) : les mots passent en texte, le reste en formule. */
export function toTex(plain: string): string {
  return plain
    .split(/((?:(?!ⁿ)\p{L}){2,}(?:['’ ]+(?:(?!ⁿ)\p{L}){2,})*)/u)
    .map((part, i) => (i % 2 ? `\\text{ ${part} }` : symbols(part)))
    .join("");
}

const symbols = (s: string) => s
  .replace(/(\d) (?=\d{3}(?!\d))/g, "$1\\,")
  .replace(/(\d),(?=\d)/g, "$1{,}")
  .replace(/√(\d+)/g, "\\sqrt{$1}")
  .replace(/(?<![\d,}])(\d+)\/(\d+)/g, "\\dfrac{$1}{$2}")
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ]+/g, (m) => `^{${[...m].map((c) => SUP[c]).join("")}}`)
  .replace(/₀/g, "_0")
  .replace(/−/g, "-")
  .replace(/×/g, "\\times ")
  .replace(/÷/g, "\\div ")
  .replace(/%/g, "\\%")
  .replace(/Δ/g, "\\Delta ");

// Dans une phrase, une formule commence par un chiffre, un signe, une parenthèse ou une lettre seule (x, a, u₀…).
// « a » suivi d'un mot est le verbe (« il y a le… »), pas la variable. « ⁿ » compte comme une lettre pour Unicode.
const LETTER = "(?<![\\p{L}'’])(?:ax|bx|sx|ac|[bcefknpqrsuxy]|a(?! \\p{L}{2}))(?!(?!ⁿ)[\\p{L}'’])";
const START = `[0-9(√Δ−?]|${LETTER}|(?<![\\p{L}])[uf](?=[₀(])`;
const NEXT = `[0-9(){}+−×÷=√%²³⁰¹⁴⁵⁶⁷⁸⁹ⁿ₀!/?Δ]|,(?=\\d)| (?=[0-9(√Δ−?+×÷=]|${LETTER})|(?<=\\d)x|${LETTER}|(?<![\\p{L}])[uf](?=[₀(])`;
const FORMULA = new RegExp(`((?:${START})(?:${NEXT})*)`, "u");

/** Découpe une phrase : les morceaux d'indice impair sont des formules, les autres du texte. */
export function splitFormulas(sentence: string): string[] {
  const parts = sentence.split(new RegExp(FORMULA, "gu"));
  for (let i = 1; i < parts.length; i += 2) {
    // La parenthèse qui ouvre ou ferme la phrase reste dans le texte.
    const count = (c: string) => parts[i].split(c).length;
    while (/[ (]$/.test(parts[i]) || (parts[i].endsWith(")") && count(")") > count("("))) {
      parts[i + 1] = parts[i].slice(-1) + parts[i + 1];
      parts[i] = parts[i].slice(0, -1);
    }
    // Une parenthèse de français (« zéro(s) ») n'est pas une formule.
    if (/[0-9x?Δ=]|^(?:ax|bx|sx|ac|[abcefknpqru])$/.test(parts[i])) continue;
    parts[i - 1] += parts[i] + (parts[i + 1] ?? "");
    parts.splice(i, 2);
    i -= 2;
  }
  return parts;
}
