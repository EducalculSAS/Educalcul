import type { PythonRun } from "@/lib/pyodideInteractive";

type Runner = (code: string, replay: string[] | null) => Promise<PythonRun>;

const clean = (text: string) => text.split("\n").map((line) => line.trim()).join("\n").trim();
const loose = (text: string) => text.replace(/[\s,;]+/g, " ").trim().toLowerCase();

/**
 * Le programme de l'élève donne-t-il le résultat attendu ? La réponse de référence est exécutée avec les mêmes saisies
 * et les deux affichages sont comparés. `null` = impossible à juger ainsi (rien d'affiché, hasard, référence qui ne
 * s'exécute pas seule) : la correction habituelle prend le relais.
 */
export async function judgeRun(expected: string, code: string, shown: PythonRun, run: Runner): Promise<boolean | null> {
  if (shown.failed) return false;
  const reference = await run(expected, [...shown.inputs]);
  if (reference.unavailable) return null;
  if (reference.failed) {
    // Réponse attendue écrite comme un résultat (« 0 1 2 ») et non comme un programme.
    return /SyntaxError/.test(reference.text) && loose(shown.text) === loose(expected) ? true : null;
  }
  if (!clean(reference.text)) return null;
  // Deux passages différents : le programme tire au hasard, l'affichage ne prouve rien.
  const again = await run(expected, [...shown.inputs]);
  if (clean(again.text) !== clean(reference.text)) return null;
  const student = await run(code, [...shown.inputs]);
  return !student.failed && clean(student.text) === clean(reference.text);
}
