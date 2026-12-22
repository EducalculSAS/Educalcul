import { runPython, type PythonRun } from "@/lib/pyodideInteractive";

const MAX_MS = 8000;

/** JavaScript de l'élève, exécuté à part (Worker) : il n'atteint pas la page et une boucle sans fin est interrompue. */
function runJavascript(code: string, replay: string[] | null): Promise<PythonRun> {
  // Tout le préambule tient sur la ligne 1 : la ligne N du programme est la ligne N + 1 du Worker.
  const head = `self.__out=[];self.__used=[];const __replay=${JSON.stringify(replay)};console.log=(...a)=>{const t=a.map(v=>typeof v==="object"?JSON.stringify(v):String(v)).join(" ");self.__out.push(t);postMessage({log:t});};self.print=console.log;self.prompt=()=>{if(!__replay||!__replay.length)throw new Error("input");const v=__replay.shift();self.__used.push(v);return v;};`;
  const url = URL.createObjectURL(new Blob([`${head}\n${code}\n;postMessage({text:self.__out.join("\\n"),inputs:self.__used});`], { type: "text/javascript" }));
  return new Promise((resolve) => {
    const worker = new Worker(url);
    const done = (result: PythonRun) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(result);
    };
    const timer = setTimeout(() => done({ text: "boucle sans fin", failed: true, inputs: [] }), MAX_MS);
    // Chaque affichage arrive au fil de l'eau : une erreur ne les fait pas perdre.
    const shown: string[] = [];
    worker.onmessage = (e: MessageEvent<{ log?: string; text: string; inputs: string[] }>) => {
      if (e.data.log !== undefined) shown.push(e.data.log);
      else done({ text: e.data.text, inputs: e.data.inputs, failed: false });
    };
    worker.onerror = (e) => {
      e.preventDefault();
      const syntax = /SyntaxError/.test(e.message) ? "SyntaxError " : "";
      done({ text: `${syntax}line:${Math.min(code.trimEnd().split("\n").length, Math.max(1, e.lineno - 1))} ${e.message}`, failed: true, inputs: [], output: shown.join("\n") });
    };
  });
}

/** Exécute un programme dans l'un des langages que le navigateur sait lancer. */
export const runCode = (language: string, code: string, replay: string[] | null = null): Promise<PythonRun> =>
  language === "javascript" ? runJavascript(code, replay) : runPython(code, replay);
