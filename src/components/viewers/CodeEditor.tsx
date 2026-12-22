"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { IndentDecrease, IndentIncrease, Play } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import { applyCodeKey, highlightPython, shiftLines, type CodeEdit } from "@/lib/codeEditing";
import { runPython } from "@/lib/pyodideInteractive";

/** Symboles pénibles à trouver sur un clavier de téléphone. */
const KEYS = [":", "(", ")", "=", '"', "+", "-", "*", "/", "<", ">", "[", "]", "_"];
const TEXT = "m-0 whitespace-pre font-mono text-[16px] leading-6 py-3 pl-2 pr-6";

/** Petit éditeur de code : numéros de ligne, couleurs, indentation automatique, touches utiles et exécution. */
export default function CodeEditor({ value, onChange, disabled, starter = "", language = "python", ariaLabel = "Ton code" }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  starter?: string;
  language?: string;
  ariaLabel?: string;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<CodeEdit | null>(null);
  const [run, setRun] = useState<{ text: string; failed: boolean } | null>(null);
  const [running, setRunning] = useState(false);
  const isPython = language.toLowerCase() === "python";
  const code = value || starter;
  const lines = code.split("\n").length;

  useLayoutEffect(() => {
    const next = caret.current;
    caret.current = null;
    if (next) area.current?.setSelectionRange(next.start, next.end);
  }, [value]);

  const current = (): CodeEdit => ({ value: code, start: area.current?.selectionStart ?? code.length, end: area.current?.selectionEnd ?? code.length });
  const commit = (next: CodeEdit) => {
    if (next.value === code) {
      area.current?.setSelectionRange(next.start, next.end);
      return;
    }
    caret.current = next;
    onChange(next.value);
  };
  const type = (key: string) => {
    const state = current();
    area.current?.focus();
    commit(applyCodeKey(state, key) ?? { value: code.slice(0, state.start) + key + code.slice(state.end), start: state.start + key.length, end: state.start + key.length });
  };
  const indent = (back: boolean) => {
    const state = current();
    area.current?.focus();
    commit(shiftLines(state, back));
  };
  const execute = async () => {
    setRunning(true);
    setRun(await runPython(code));
    setRunning(false);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-[rgba(197,161,72,0.35)] bg-[#0f1a30] text-left" data-code-editor>
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10">
        <span className="text-xs font-semibold text-[#e2c46e]">{isPython ? "Python" : language}</span>
        {isPython && (
          <GlassButton onClick={execute} disabled={running || !code.trim()} variant="gold" size="sm">
            <Play className="w-3.5 h-3.5 fill-current" />
            {running ? "Exécution…" : "Exécuter"}
          </GlassButton>
        )}
      </div>

      <div className="flex max-h-[360px] overflow-y-auto">
        <div aria-hidden="true" className="select-none shrink-0 w-9 py-3 pr-2 text-right font-mono text-[13px] leading-6 text-white/30">
          {Array.from({ length: Math.max(lines, 5) }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <div className="flex-1 min-w-0 overflow-x-auto">
          <div className="relative w-max min-w-full min-h-[144px]">
            <pre aria-hidden="true" className={`${TEXT} bg-transparent text-[#e8eefb] pointer-events-none`} style={{ background: "transparent" }} dangerouslySetInnerHTML={{ __html: highlightPython(code) + "\n" }} />
            <textarea
              ref={area}
              value={code}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                // Échap rend la touche Tab au navigateur (navigation au clavier).
                if (e.key === "Escape") return area.current?.blur();
                if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return;
                const next = applyCodeKey(current(), e.key, e.shiftKey);
                if (!next) return;
                e.preventDefault();
                commit(next);
              }}
              className={`${TEXT} absolute inset-0 w-full h-full resize-none overflow-hidden bg-transparent border-0 outline-none`}
              style={{ color: "transparent", caretColor: "#fff", background: "transparent", WebkitTextFillColor: "transparent" }}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              wrap="off"
              aria-label={ariaLabel}
            />
          </div>
        </div>
      </div>

      {!disabled && (
        // preventDefault : toucher un bouton ne doit pas refermer le clavier du téléphone.
        <div className="flex gap-1.5 overflow-x-auto px-2 py-2 border-t border-white/10" onMouseDown={(e) => e.preventDefault()}>
          <GlassButton onClick={() => indent(true)} variant="navy" size="sm" className="shrink-0"><IndentDecrease className="w-4 h-4" /><span className="sr-only">Reculer la ligne</span></GlassButton>
          <GlassButton onClick={() => indent(false)} variant="navy" size="sm" className="shrink-0"><IndentIncrease className="w-4 h-4" /><span className="sr-only">Décaler la ligne</span></GlassButton>
          {KEYS.map((key) => (
            <GlassButton key={key} onClick={() => type(key)} variant="navy" size="sm" className="shrink-0 font-mono min-w-10">{key}</GlassButton>
          ))}
        </div>
      )}

      {run && (
        <pre className={`m-0 rounded-none px-3 py-2 border-t border-white/10 bg-[#0b1424] font-mono text-sm whitespace-pre-wrap overflow-x-auto ${run.failed ? "text-[#fca5a5]" : "text-[#a5f3c0]"}`}>{run.text}</pre>
      )}
    </div>
  );
}
