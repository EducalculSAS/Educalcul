/**
 * Execution reelle de Python dans le navigateur via Pyodide (WASM), pour le
 * bloc "algo_sandbox". Chargement paresseux : le runtime (~10 Mo) n'est
 * telecharge qu'au premier clic sur "Executer", jamais au chargement de la
 * page. Une seule instance Pyodide est partagee entre tous les blocs de la
 * page (cout de demarrage eleve, ~1-3s).
 */

import { applyCodeKey } from "@/lib/codeEditing";
import { summarizeError } from "@/lib/codeLanguages";

declare global {
  interface Window {
    loadPyodide?: (opts?: { indexURL?: string }) => Promise<PyodideInterface>;
  }
}

/** Au-delà, le programme est arrêté : une boucle sans fin figerait toute la page. */
const MAX_SECONDS = 8;

/**
 * `input()` ouvre la petite fenêtre de saisie du navigateur avec la question, puis recopie la réponse dans la sortie.
 * Annuler lève une RuntimeError, surtout pas KeyboardInterrupt : Python relance celle-ci hors de la promesse et elle
 * finissait dans le journal d'erreurs du site.
 * Pour corriger, on rejoue des réponses déjà données (`replay`) et la question n'est pas recopiée : seuls les `print` comptent.
 */
function prelude(replay: string[] | null): string {
  return `
import builtins, js, json, sys, time
_replay = json.loads(${JSON.stringify(JSON.stringify(replay))})
_used = []
_start = [time.time()]
def _input(message=""):
    if _replay is None:
        value = js.window.prompt(str(message))
        if value is None:
            raise RuntimeError("Saisie annulée")
        print(str(message) + value)
    else:
        if not _replay:
            raise EOFError("input")
        value = _replay.pop(0)
    _used.append(value)
    _start[0] = time.time()
    return value
builtins.input = _input
def _watch(frame, event, arg):
    if time.time() - _start[0] > ${MAX_SECONDS}:
        raise TimeoutError("Programme arrêté : boucle sans fin ?")
    return _watch
sys.settrace(_watch)
`;
}

type PyodideInterface = {
  runPythonAsync: (code: string, options?: { globals: unknown }) => Promise<unknown>;
  toPy: (value: object) => unknown;
  setStdout: (options: { batched: (msg: string) => void }) => void;
  setStderr: (options: { batched: (msg: string) => void }) => void;
};

const PYODIDE_VERSION = "0.26.4";
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodidePromise: Promise<PyodideInterface> | null = null;
let ready = false;

export const isPythonReady = () => ready;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Impossible de charger Pyodide."));
    document.head.appendChild(script);
  });
}

/** Télécharge Python à l'avance (un éditeur est à l'écran), sauf si l'élève économise ses données. */
export function preloadPython() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  getPyodide().catch(() => {});
}

async function getPyodide(): Promise<PyodideInterface> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadScript(`${PYODIDE_CDN}pyodide.js`);
      if (!window.loadPyodide) throw new Error("Pyodide indisponible après chargement du script.");
      const pyodide = await window.loadPyodide({ indexURL: PYODIDE_CDN });
      ready = true;
      return pyodide;
    })();
    // Échec (réseau coupé…) : le prochain clic réessaie au lieu de garder l'erreur.
    pyodidePromise.catch(() => { pyodidePromise = null; });
  }
  return pyodidePromise;
}

export interface PythonRun {
  text: string;
  failed: boolean;
  /** En cas d'erreur : ce que le programme avait affiché avant. */
  output?: string;
  /** Ce qui a été saisi aux `input()`, dans l'ordre. */
  inputs: string[];
  /** Python n'a pas pu être chargé : le programme n'a pas tourné. */
  unavailable?: boolean;
}

/**
 * Une seule exécution à la fois : Pyodide et `sys.settrace` sont partagés, et une relance qui chevauche
 * une saisie en cours mélangerait les variables et les réponses. Chaque exécution attend la précédente.
 */
let queue: Promise<unknown> = Promise.resolve();

/** Exécute du Python (variables neuves à chaque fois) et renvoie ce qu'il affiche, ou le message d'erreur.
 * Ne rejette jamais : une annulation de saisie ou une erreur de l'élève est rendue dans le
 * résultat ; une promesse qui remonterait jusqu'au journal d'erreurs du site ne doit pas arriver. */
export function runPython(code: string, replay: string[] | null = null): Promise<PythonRun> {
  // `queue` ne rejette jamais (catch ci-dessous) : l'exécution suivante part toujours.
  const next = queue.then(() => runPythonNow(code, replay));
  queue = next.catch(() => {});
  return next;
}

async function runPythonNow(code: string, replay: string[] | null): Promise<PythonRun> {
  let pyodide: PyodideInterface;
  try {
    pyodide = await getPyodide();
  } catch (err) {
    return { text: `Erreur de chargement : ${err instanceof Error ? err.message : String(err)}`, failed: true, inputs: [], unavailable: true };
  }
  const lines: string[] = [];
  pyodide.setStdout({ batched: (msg) => lines.push(msg) });
  pyodide.setStderr({ batched: (msg) => lines.push(msg) });
  let failed = false;
  let output: string | undefined;
  try {
    await pyodide.runPythonAsync(prelude(replay));
    try {
      const result = await pyodide.runPythonAsync(code, { globals: pyodide.toPy({}) });
      if (result !== undefined && result !== null && lines.length === 0 && replay === null) lines.push(String(result));
    } catch (err) {
      // Saisie annulée ou erreur de l'élève : affichée telle quelle, jamais relancée.
      failed = true;
      output = lines.join("\n");
      lines.push(String(err));
    }
  } catch (err) {
    failed = true;
    output = lines.join("\n");
    lines.push(String(err));
  }
  let inputs: string[] = [];
  try {
    inputs = JSON.parse(String(await pyodide.runPythonAsync("sys.settrace(None); json.dumps(_used)"))) as string[];
  } catch {
    // Nettoyage interne qui a échoué : rien à montrer à l'élève, le résultat reste valable.
  }
  return { text: lines.join("\n"), failed, inputs, output };
}

function wireAlgoSandbox(figure: HTMLElement) {
  const button = figure.querySelector<HTMLButtonElement>(".algo-sandbox-run");
  const textarea = figure.querySelector<HTMLTextAreaElement>(".algo-sandbox-code");
  const output = figure.querySelector<HTMLElement>(".algo-sandbox-output");
  if (!button || !textarea || !output || button.dataset.wired) return;
  button.dataset.wired = "1";

  // Libellé sans symbole (les cours déjà enregistrés portent « ▶ ») et même verre liquide que les autres boutons.
  const label = "Exécuter";
  button.textContent = label;
  button.classList.add("liquid-glass-btn", "backdrop-blur-[32px]", "backdrop-saturate-[1.2]");
  button.dataset.variant = "navy";
  // Le code entier est visible, sans petite fenêtre à faire défiler.
  const fit = () => { textarea.style.height = "auto"; textarea.style.height = `${textarea.scrollHeight}px`; };
  fit();
  textarea.addEventListener("input", fit);
  // Même aide à l'indentation que dans les exercices.
  textarea.autocapitalize = "off";
  textarea.setAttribute("autocorrect", "off");
  textarea.addEventListener("keydown", (e) => {
    if (textarea.readOnly || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const next = applyCodeKey({ value: textarea.value, start: textarea.selectionStart, end: textarea.selectionEnd }, e.key, e.shiftKey);
    if (!next) return;
    e.preventDefault();
    textarea.value = next.value;
    textarea.setSelectionRange(next.start, next.end);
    fit();
  });

  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "Exécution…";
    const run = await runPython(textarea.value);
    const { text, failed } = run;
    // Une erreur : sa ligne et le message exact ; sinon seul ce que le programme affiche apparaît.
    const error = failed ? summarizeError(text) : null;
    output.textContent = error ? [run.output, error.message, error.detail].filter(Boolean).join("\n") : text;
    output.classList.toggle("algo-sandbox-output-error", failed);
    output.hidden = !output.textContent;
    button.disabled = false;
    button.textContent = label;
  });
}

export function enhanceAlgoSandboxes(root: ParentNode | null | undefined) {
  if (!root || typeof window === "undefined") return;
  root.querySelectorAll<HTMLElement>(".course-figure-algo-sandbox").forEach(wireAlgoSandbox);
}
