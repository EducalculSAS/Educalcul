/** Langages d'un mini-exercice de code. « runnable » : le navigateur sait exécuter le programme. */
export const CODE_LANGUAGES = [
  { id: "python", label: "Python", emblem: "python", runnable: true },
  { id: "javascript", label: "JavaScript", emblem: "javascript", runnable: true },
  { id: "scratch", label: "Scratch", emblem: "scratch", runnable: false },
  { id: "algo", label: "Algo", emblem: "algo", runnable: false },
] as const;

export type CodeLanguage = (typeof CODE_LANGUAGES)[number]["id"];

export const codeLanguage = (id?: string) => CODE_LANGUAGES.find((l) => l.id === id?.toLowerCase()) ?? CODE_LANGUAGES[0];

/** Langage proposé quand l'admin n'a rien choisi : la réponse attendue dit si c'est du Scratch ou du pseudo-code. */
export function guessLanguage(question: string, answer = ""): CodeLanguage {
  if (/javascript/i.test(question)) return "javascript";
  if (/python|```/i.test(question) || /print\(|input\(|range\(|\bdef \w/.test(answer)) return "python";
  if (/\b(avancer|tourner)\b|répéter \d+ fois/i.test(answer)) return "scratch";
  if (/←|\bsi\b[^\n]*\balors\b|\bafficher\b|\bpour \w+ (de|allant)\b|\btant que\b/i.test(answer)) return "algo";
  return "python";
}

export interface CodeFailure {
  line: number | null;
  message: string;
  /** Le message exact donné par le langage (« NameError: … »). */
  detail: string;
}

/** D'une trace technique : à quelle ligne du programme, et le message exact du langage (sans la cuisine interne). */
export function summarizeError(text: string): CodeFailure {
  const found = [...text.matchAll(/(?:File "<exec>", line |\bline:)(\d+)/g)].pop();
  const line = found ? Number(found[1]) : null;
  const last = [...text.matchAll(/^(?:\w+\.)*\w*(?:Error|Exception|Interrupt|Exit|Iteration)\b/gm)].pop();
  const detail = (last ? text.slice(last.index) : text).replace(/^(?:SyntaxError )?line:\d+ (?:Uncaught )?/, "").trim();
  if (/sans fin/.test(text)) return { line: null, message: "Erreur : boucle sans fin", detail: "" };
  if (/Saisie annulée/.test(text)) return { line: null, message: "Saisie annulée", detail: "" };
  return { line, message: line ? `Erreur ligne ${line}` : "Erreur", detail };
}
