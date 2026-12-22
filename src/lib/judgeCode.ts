import type { PythonRun } from "@/lib/pyodideInteractive";

type Runner = (code: string, replay: string[] | null) => Promise<PythonRun>;

const clean = (text: string) => text.split("\n").map((line) => line.trim()).join("\n").trim();
const loose = (text: string) => text.replace(/[\s,;]+/g, " ").trim().toLowerCase();

/** Réponse attendue saisie avec du HTML (« <pre><code>…</code></pre> ») → le code seul. */
export const plainCode = (answer: string) =>
  answer
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(pre|code|p|strong|em|span|div)\b[^>]*>/gi, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .trim();

/**
 * Le programme de l'élève donne-t-il le résultat attendu ? La réponse de référence est exécutée avec les mêmes saisies
 * et les deux affichages sont comparés. `null` = impossible à juger ainsi (rien d'affiché, hasard, référence qui ne
 * s'exécute pas seule) : la correction habituelle prend le relais.
 */
export async function judgeRun(expected: string, code: string, shown: PythonRun, run: Runner): Promise<boolean | null> {
  const solution = plainCode(expected);
  const reference = await run(solution, [...shown.inputs]);
  if (reference.unavailable) return null;
  if (reference.failed) {
    // Réponse attendue écrite comme un résultat (« 0 1 2 ») et non comme un programme.
    // Sinon (pseudo-code, phrase…) la référence ne prouve rien, même si le programme de l'élève a planté.
    return !shown.failed && /SyntaxError/.test(reference.text) && loose(shown.text) === loose(solution) ? true : null;
  }
  if (shown.failed) return false;
  if (!clean(reference.text)) return null;
  // Deux passages différents : le programme tire au hasard, l'affichage ne prouve rien.
  const again = await run(solution, [...shown.inputs]);
  if (clean(again.text) !== clean(reference.text)) return null;
  const student = await run(code, [...shown.inputs]);
  return !student.failed && clean(student.text) === clean(reference.text);
}
