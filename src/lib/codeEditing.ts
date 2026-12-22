/** Aide à la saisie de code (indentation automatique) partagée par l'éditeur React et le bac à sable des cours. */
export interface CodeEdit {
  value: string;
  start: number;
  end: number;
}

export const INDENT = "    ";

const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}", '"': '"' };

const lineStartOf = (value: string, pos: number) => value.lastIndexOf("\n", pos - 1) + 1;

function insert(value: string, start: number, end: number, text: string, caret = text.length): CodeEdit {
  return { value: value.slice(0, start) + text + value.slice(end), start: start + caret, end: start + caret };
}

/** Début du mot qui précède `pos` (espaces compris) : effacement mot par mot, touche effacer gardée appuyée. */
export function previousWordStart(value: string, pos: number): number {
  const before = value.slice(0, pos);
  return pos - (before.match(/(?:[\p{L}\p{N}_]+|[^\p{L}\p{N}_\s]+|\n)?[^\S\n]*$/u)?.[0].length || Math.min(1, pos));
}

/** Décale d'un cran (ou recule) toutes les lignes touchées par la sélection. */
export function shiftLines({ value, start, end }: CodeEdit, back: boolean): CodeEdit {
  const from = lineStartOf(value, start);
  const lines = value.slice(from, end).split("\n");
  let first = 0;
  let total = 0;
  const next = lines.map((line, i) => {
    const delta = back ? -Math.min(INDENT.length, line.length - line.trimStart().length) : INDENT.length;
    if (i === 0) first = delta;
    total += delta;
    return back ? line.slice(-delta) : INDENT + line;
  });
  const newStart = Math.max(from, start + first);
  return { value: value.slice(0, from) + next.join("\n") + value.slice(end), start: newStart, end: Math.max(newStart, end + total) };
}

/** Ce que doit faire une touche ; `null` = comportement normal du navigateur. */
export function applyCodeKey(state: CodeEdit, key: string, shift = false): CodeEdit | null {
  const { value, start, end } = state;
  const before = value.slice(lineStartOf(value, start), start);
  if (key === "Enter") {
    const indent = before.match(/^[ \t]*/)![0];
    // Après « : » un bloc s'ouvre ; après return/pass/break/continue il se termine.
    const opens = /[:{]\s*(#.*|\/\/.*)?$/.test(before);
    const closes = /^\s*(return|pass|break|continue)\b/.test(before);
    const next = opens ? indent + INDENT : closes ? indent.slice(0, -INDENT.length) : indent;
    return insert(value, start, end, "\n" + next);
  }
  if (key === "Tab") {
    if (shift || value.slice(start, end).includes("\n")) return shiftLines(state, shift);
    return insert(value, start, end, " ".repeat(INDENT.length - (before.length % INDENT.length)));
  }
  if (start !== end) return null;
  // Effacer dans l'indentation recule d'un cran entier.
  if (key === "Backspace") {
    if (!before || before.trim()) return null;
    const cut = before.length % INDENT.length || INDENT.length;
    return insert(value, start - cut, start, "");
  }
  // La fermeture déjà présente est simplement franchie.
  if ((key === ")" || key === "]" || key === "}" || key === '"') && value[start] === key) return { value, start: start + 1, end: start + 1 };
  const close = PAIRS[key];
  if (close && (!value[start] || /[\s)\]},:]/.test(value[start])) && !(key === '"' && /[\w"]$/.test(before))) {
    return insert(value, start, end, key + close, 1);
  }
  return null;
}

/** La question demande-t-elle d'écrire du code ? L'admin peut forcer le choix, mini-exercice par mini-exercice. */
export function isCodeQuestion(question: string, answer = ""): boolean {
  const q = question.replace(/<[^>]+>/g, " ");
  const a = answer.replace(/<[^>]+>/g, "\n");
  if (/(^|\n)\s*(def |for \w+ in |while .+:|if .+:|print\(|import |from \w+ import )|=\s*(int\(|float\()?input\(/.test(a)) return true;
  // « Programme de calcul » (maths) et les réponses à rédiger en français ne sont pas du code.
  if (/programme de calcul|en français|décri[st]|les étapes/i.test(q)) return false;
  const verb = "(écris|écrire|complète|compléter|propose|rédige|corrige|modifie)";
  if (new RegExp(`${verb}[^.?!:]{0,60}(programme|script|algorithme|\\bcode\\b|boucle|fonction python|instruction conditionnelle)`, "i").test(q)) return true;
  if (!/```|python|\bdef \w|print\(|input\(|range\(/i.test(q)) return false;
  return new RegExp(`${verb}|donne|quelle (instruction|ligne)`, "i").test(q) && /instruction|ligne|fonction|condition|programme|code/i.test(q)
    || /^\s*[a-zA-Z_]\w*\s*(\+|-|\*)?=[^=]/.test(a);
}

const COMMENT = { python: "#.*", javascript: "\\/\\/.*", other: "(?!)" };
const KEYWORDS = {
  python: "def|return|if|elif|else|for|while|in|not|and|or|import|from|as|break|continue|pass|class|True|False|None",
  javascript: "const|let|var|function|return|if|else|for|while|of|in|new|break|continue|true|false|null|undefined",
  other: "si|alors|sinon|pour|tant que|répéter|faire|fin|afficher|lire|retourner|avancer|tourner",
};
const BUILTINS = {
  python: "print|input|range|int|float|str|len|abs|round|min|max|sum|sqrt|randint",
  javascript: "console|log|prompt|print|Math|Number|String|push|length",
  other: "(?!)",
};
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Coloration (HTML échappé) du calque affiché sous la zone de saisie ; les couleurs sont dans globals.css (.tk-*). */
export function highlightCode(code: string, language = "python"): string {
  const l = language === "python" || language === "javascript" ? language : "other";
  const tokens = new RegExp(
    `(${COMMENT[l]})|("(?:[^"\\\\\\n]|\\\\.)*"?|'(?:[^'\\\\\\n]|\\\\.)*'?)|(?<![\\wÀ-ÿ])(${KEYWORDS[l]})(?![\\wÀ-ÿ])|(?<![\\wÀ-ÿ])(${BUILTINS[l]})(?![\\wÀ-ÿ])|(\\b\\d+(?:\\.\\d+)?\\b)`,
    l === "other" ? "gi" : "g",
  );
  let out = "";
  let last = 0;
  for (const m of code.matchAll(tokens)) {
    const group = m.slice(1).findIndex((g) => g !== undefined);
    out += esc(code.slice(last, m.index)) + `<span class="tk-${"cskbn"[group]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}
