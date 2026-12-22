/**
 * Execution reelle de Python dans le navigateur via Pyodide (WASM), pour le
 * bloc "algo_sandbox". Chargement paresseux : le runtime (~10 Mo) n'est
 * telecharge qu'au premier clic sur "Executer", jamais au chargement de la
 * page. Une seule instance Pyodide est partagee entre tous les blocs de la
 * page (cout de demarrage eleve, ~1-3s).
 */

import { applyCodeKey } from "@/lib/codeEditing";

declare global {
  interface Window {
    loadPyodide?: (opts?: { indexURL?: string }) => Promise<PyodideInterface>;
  }
}

/** `input()` ouvre la petite fenêtre de saisie du navigateur avec la question, puis recopie la réponse dans la sortie. */
const INPUT_PRELUDE = `
import builtins, js
def _input(message=""):
    value = js.window.prompt(str(message))
    if value is None:
        raise KeyboardInterrupt("Saisie annulée")
    print(str(message) + value)
    return value
builtins.input = _input
`;

type PyodideInterface = {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched: (msg: string) => void }) => void;
  setStderr: (options: { batched: (msg: string) => void }) => void;
};

const PYODIDE_VERSION = "0.26.4";
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodidePromise: Promise<PyodideInterface> | null = null;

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

async function getPyodide(): Promise<PyodideInterface> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      await loadScript(`${PYODIDE_CDN}pyodide.js`);
      if (!window.loadPyodide) throw new Error("Pyodide indisponible après chargement du script.");
      return window.loadPyodide({ indexURL: PYODIDE_CDN });
    })();
    // Échec (réseau coupé…) : le prochain clic réessaie au lieu de garder l'erreur.
    pyodidePromise.catch(() => { pyodidePromise = null; });
  }
  return pyodidePromise;
}

/** Exécute du Python et renvoie ce qu'il affiche (ou le message d'erreur). */
export async function runPython(code: string): Promise<{ text: string; failed: boolean }> {
  let pyodide: PyodideInterface;
  try {
    pyodide = await getPyodide();
  } catch (err) {
    return { text: `Erreur de chargement : ${err instanceof Error ? err.message : String(err)}`, failed: true };
  }
  const lines: string[] = [];
  pyodide.setStdout({ batched: (msg) => lines.push(msg) });
  pyodide.setStderr({ batched: (msg) => lines.push(msg) });
  try {
    await pyodide.runPythonAsync(INPUT_PRELUDE);
    const result = await pyodide.runPythonAsync(code);
    if (result !== undefined && result !== null && lines.length === 0) lines.push(String(result));
    return { text: lines.length ? lines.join("\n") : "(aucune sortie)", failed: false };
  } catch (err) {
    return { text: (lines.length ? lines.join("\n") + "\n" : "") + String(err), failed: true };
  }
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
    const { text, failed } = await runPython(textarea.value);
    output.textContent = text;
    output.classList.toggle("algo-sandbox-output-error", failed);
    output.hidden = false;
    button.disabled = false;
    button.textContent = label;
  });
}

export function enhanceAlgoSandboxes(root: ParentNode | null | undefined) {
  if (!root || typeof window === "undefined") return;
  root.querySelectorAll<HTMLElement>(".course-figure-algo-sandbox").forEach(wireAlgoSandbox);
}
