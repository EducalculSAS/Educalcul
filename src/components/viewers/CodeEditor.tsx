"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { IndentDecrease, IndentIncrease, Play } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import Emblem3D from "@/components/Emblem3D";
import { applyCodeKey, highlightCode, shiftLines, type CodeEdit } from "@/lib/codeEditing";
import { codeLanguage, summarizeError } from "@/lib/codeLanguages";
import type { PythonRun } from "@/lib/pyodideInteractive";
import { runCode } from "@/lib/runCode";

/** Symboles pénibles à trouver sur un clavier de téléphone. */
const KEYS = [":", "(", ")", "=", '"', "+", "-", "*", "/", "<", ">", "[", "]", "_"];
/** En style direct : la typographie des cours (.prose) et les règles globales ne doivent pas décaler les numéros,
 * le calque coloré et le curseur les uns par rapport aux autres. */
const TEXT: CSSProperties = {
  margin: 0, padding: "12px 24px 12px 8px", border: 0, whiteSpace: "pre", letterSpacing: "normal", fontWeight: 400,
  fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, monospace', fontSize: 16, lineHeight: "24px",
};

/** Petit éditeur de code : numéros de ligne, couleurs, indentation automatique, touches utiles et exécution. */
export default function CodeEditor({ value, onChange, disabled, starter = "", language = "python", ariaLabel = "Ton code", flush, onRun, footer }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  starter?: string;
  language?: string;
  ariaLabel?: string;
  /** Fondu dans la fiche qui le porte : ni cadre ni coins arrondis. */
  flush?: boolean;
  /** Appelé après chaque exécution (correction). */
  onRun?: (result: PythonRun) => Promise<void> | void;
  /** Sous l'affichage du programme (verdict). */
  footer?: ReactNode;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<CodeEdit | null>(null);
  const [run, setRun] = useState<PythonRun | null>(null);
  const [running, setRunning] = useState(false);
  const lang = codeLanguage(language);
  // Erreur du dernier essai (effacée dès qu'on modifie le programme).
  const failure = run?.failed && !run.unavailable ? summarizeError(run.text) : null;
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
    edit(next.value);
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
    // Scratch et pseudo-code ne s'exécutent pas : la réponse part directement en correction.
    if (!lang.runnable) {
      setRunning(true);
      await onRun?.({ text: "", failed: false, inputs: [] });
      setRunning(false);
      return;
    }
    setRunning(true);
    const result = await runCode(lang.id, code);
    setRun(result);
    await onRun?.(result);
    setRunning(false);
  };
  const edit = (next: string) => {
    setRun(null);
    onChange(next);
  };

  return (
    <div className={`not-prose overflow-hidden text-left bg-[var(--code-bg)] ${flush ? "" : "border border-[rgba(197,161,72,0.35)] rounded-2xl"}`} data-code-editor>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <span className="flex items-center gap-2 text-sm font-bold text-[var(--code-text)]">
          <Emblem3D kind={lang.emblem} size={26} float={false} /> {lang.label}
        </span>
        {(lang.runnable || onRun) && (
          <GlassButton onClick={execute} disabled={running || !code.trim()} variant="gold" size="sm">
            <Play className="w-3.5 h-3.5 fill-current" />
            {lang.runnable ? (running ? "Exécution…" : "Exécuter") : running ? "Correction…" : "Corriger"}
          </GlassButton>
        )}
      </div>

      <div className="flex">
        <div aria-hidden="true" className="select-none shrink-0 w-9 text-right text-[var(--code-gutter)]" style={{ ...TEXT, padding: "12px 8px 12px 0" }}>
          {Array.from({ length: Math.max(lines, 10) }, (_, i) => <div key={i} style={{ height: 24 }} className={failure?.line === i + 1 ? "font-bold text-[var(--code-error)]" : undefined}>{i + 1}</div>)}
        </div>
        <div className="flex-1 min-w-0 overflow-x-auto">
          <div className="relative w-max min-w-full min-h-[264px]">
            {failure?.line && <div aria-hidden="true" className="absolute inset-x-0 h-6 bg-[var(--code-error-bg)]" style={{ top: 12 + (failure.line - 1) * 24 }} />}
            <pre aria-hidden="true" className="relative text-[var(--code-text)] pointer-events-none" style={{ ...TEXT, background: "transparent" }} dangerouslySetInnerHTML={{ __html: highlightCode(code, lang.id) + "\n" }} />
            <textarea
              ref={area}
              value={code}
              disabled={disabled}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                // Échap rend la touche Tab au navigateur (navigation au clavier).
                if (e.key === "Escape") return area.current?.blur();
                if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return;
                const next = applyCodeKey(current(), e.key, e.shiftKey);
                if (!next) return;
                e.preventDefault();
                commit(next);
              }}
              className="absolute inset-0 w-full h-full resize-none overflow-hidden outline-none"
              style={{ ...TEXT, color: "transparent", caretColor: "var(--code-text)", background: "transparent", WebkitTextFillColor: "transparent" }}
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
        <div className="flex gap-1.5 overflow-x-auto px-2 py-2" onMouseDown={(e) => e.preventDefault()}>
          <GlassButton onClick={() => indent(true)} variant="outline" size="sm" className="shrink-0"><IndentDecrease className="w-4 h-4" /><span className="sr-only">Reculer la ligne</span></GlassButton>
          <GlassButton onClick={() => indent(false)} variant="outline" size="sm" className="shrink-0"><IndentIncrease className="w-4 h-4" /><span className="sr-only">Décaler la ligne</span></GlassButton>
          {KEYS.map((key) => (
            <GlassButton key={key} onClick={() => type(key)} variant="outline" size="sm" className="shrink-0 font-mono min-w-10">{key}</GlassButton>
          ))}
        </div>
      )}

      {failure && <p role="alert" className="m-0 px-3 py-2 text-sm font-bold text-[var(--code-error)] bg-[var(--code-error-bg)]">{failure.message}</p>}
      {run?.unavailable && <p role="alert" className="m-0 px-3 py-2 text-sm text-[var(--code-error)]">Impossible de lancer le programme, réessaie.</p>}
      {/* Rien à signaler : seul ce que le programme affiche apparaît. */}
      {run && !run.failed && run.text && (
        <pre className="m-0 mx-3 mb-2 rounded-lg px-3 py-2 bg-[var(--code-out)] text-[var(--code-text)] font-mono text-sm whitespace-pre-wrap max-h-60 overflow-auto">{run.text}</pre>
      )}
      {footer}
    </div>
  );
}
