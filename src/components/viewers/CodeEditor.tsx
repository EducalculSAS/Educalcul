"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Play } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import Emblem3D from "@/components/Emblem3D";
import CustomMathKeyboard, { type MathKeyboardKey } from "@/components/CustomMathKeyboard";
import { CODE_KEYBOARD } from "@/components/viewers/codeKeyboard";
import { decrementMathKeyboardOpen, incrementMathKeyboardOpen } from "@/lib/mathKeyboardVisibility";
import { applyCodeKey, highlightCode, previousWordStart, shiftLines, type CodeEdit } from "@/lib/codeEditing";
import { codeLanguage, summarizeError } from "@/lib/codeLanguages";
import { isPythonReady, preloadPython, type PythonRun } from "@/lib/pyodideInteractive";
import { runCode } from "@/lib/runCode";

/** En style direct : la typographie des cours (.prose) et les règles globales ne doivent pas décaler les numéros,
 * le calque coloré et le curseur les uns par rapport aux autres. */
const TEXT: CSSProperties = {
  margin: 0, padding: "12px 24px 12px 8px", border: 0, whiteSpace: "pre", letterSpacing: "normal", fontWeight: 400,
  fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, monospace', fontSize: 16, lineHeight: "24px",
};

const OUTPUT = "m-0 mx-3 my-2 rounded-lg px-3 py-2 bg-[var(--code-out)] text-[var(--code-text)] font-mono text-sm whitespace-pre-wrap max-h-60 overflow-auto";

/** Petit éditeur de code : numéros de ligne, couleurs, indentation automatique, touches utiles et exécution. */
export default function CodeEditor({ value, onChange, disabled, starter = "", language = "python", ariaLabel = "Ton code", flush, readOnly, minLines = 10, onRun, footer }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  starter?: string;
  language?: string;
  ariaLabel?: string;
  /** Fondu dans la fiche qui le porte : ni cadre ni coins arrondis. */
  flush?: boolean;
  /** Exemple à lire seulement : ni saisie ni exécution. */
  readOnly?: boolean;
  /** Hauteur de départ, en lignes ; la zone grandit avec le programme. */
  minLines?: number;
  /** Appelé après chaque exécution (correction). */
  onRun?: (result: PythonRun) => Promise<void> | void;
  /** Sous l'affichage du programme (verdict). */
  footer?: ReactNode;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<CodeEdit | null>(null);
  const [run, setRun] = useState<PythonRun | null>(null);
  const [running, setRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [keyboard, setKeyboard] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  // La barre du bas de la page s'efface tant que le clavier est là (comme pour les réponses de maths).
  useEffect(() => {
    if (!keyboard) return;
    incrementMathKeyboardOpen();
    return () => decrementMathKeyboardOpen();
  }, [keyboard]);
  useEffect(() => () => { if (closing.current) clearTimeout(closing.current); }, []);

  // La ligne en cours reste au-dessus du clavier : on ne bouge la page que si elle est cachée, et juste de ce qu'il faut.
  const reveal = () => {
    const box = area.current;
    if (!box || document.activeElement !== box) return;
    const top = box.getBoundingClientRect().top + 12 + (box.value.slice(0, box.selectionStart).split("\n").length - 1) * 24;
    const hidden = top + 24 - (window.innerHeight - 340);
    if (hidden <= 0) return;
    let node: HTMLElement | null = box.parentElement;
    while (node && !(node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY))) node = node.parentElement;
    (node ?? window).scrollBy({ top: hidden + 24, behavior: "smooth" });
  };
  useEffect(() => {
    if (!keyboard) return;
    const timer = setTimeout(reveal, 260);
    return () => clearTimeout(timer);
  }, [keyboard, value]);

  // Python (quelques Mo) est préparé dès qu'un éditeur approche de l'écran : le premier « Exécuter » répond vite.
  useEffect(() => {
    const node = root.current;
    if (!node || readOnly || lang.id !== "python" || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      preloadPython();
    }, { rootMargin: "200px" });
    seen.observe(node);
    return () => seen.disconnect();
  }, [lang.id, readOnly]);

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
    area.current?.focus({ preventScroll: true });
    commit(applyCodeKey(state, key) ?? { value: code.slice(0, state.start) + key + code.slice(state.end), start: state.start + key.length, end: state.start + key.length });
  };
  const press = (key: MathKeyboardKey) => {
    if (key.text !== undefined) return type(key.text);
    const state = current();
    area.current?.focus({ preventScroll: true });
    const { start, end } = state;
    const move = (at: number) => commit({ value: code, start: at, end: at });
    if (key.cmd === "indent" || key.cmd === "dedent") return commit(shiftLines(state, key.cmd === "dedent"));
    if (key.cmd === "moveToPreviousChar") return move(Math.max(0, start - 1));
    if (key.cmd === "moveToNextChar") return move(Math.min(code.length, end + 1));
    if (key.cmd === "addRowAfter") return commit(applyCodeKey(state, "Enter")!);
    if (key.cmd === "deletePreviousWord" && start === end) {
      const from = previousWordStart(code, start);
      return commit({ value: code.slice(0, from) + code.slice(end), start: from, end: from });
    }
    if (key.cmd === "deleteBackward" || key.cmd === "deletePreviousWord") {
      const from = start === end ? Math.max(0, start - 1) : start;
      commit(applyCodeKey(state, "Backspace") ?? { value: code.slice(0, from) + code.slice(end), start: from, end: from });
    }
  };
  const execute = async () => {
    area.current?.blur();
    // Scratch et pseudo-code ne s'exécutent pas : la réponse part directement en correction.
    if (!lang.runnable) {
      setRunning(true);
      await onRun?.({ text: "", failed: false, inputs: [] });
      setRunning(false);
      return;
    }
    setRunning(true);
    setLoading(lang.id === "python" && !isPythonReady());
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
    <>
    <div ref={root} className={`not-prose overflow-hidden text-left bg-[var(--code-bg)] ${flush ? "" : "border border-[rgba(197,161,72,0.35)] rounded-2xl"}`} data-code-editor>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <span className="flex items-center gap-2 text-sm font-bold text-[var(--code-text)]">
          <Emblem3D kind={lang.emblem} size={34} float={false} /> {lang.label}
        </span>
        {!readOnly && (lang.runnable || onRun) && (
          <GlassButton onClick={execute} disabled={running || !code.trim()} variant="gold" size="sm">
            <Play className="w-3.5 h-3.5 fill-current" />
            {lang.runnable ? (running ? (loading ? "Chargement de Python…" : "Exécution…") : "Exécuter") : running ? "Correction…" : "Corriger"}
          </GlassButton>
        )}
      </div>

      <div className="flex">
        <div aria-hidden="true" className="select-none shrink-0 w-9 text-right text-[var(--code-gutter)]" style={{ ...TEXT, padding: "12px 8px 12px 0" }}>
          {Array.from({ length: Math.max(lines, minLines) }, (_, i) => <div key={i} style={{ height: 24 }} className={failure?.line === i + 1 ? "font-bold text-[var(--code-error)]" : undefined}>{i + 1}</div>)}
        </div>
        <div className="flex-1 min-w-0 overflow-x-auto overflow-y-hidden">
          <div className="relative w-max min-w-full" style={{ minHeight: minLines * 24 + 24 }}>
            {failure?.line && <div aria-hidden="true" className="absolute inset-x-0 h-6 bg-[var(--code-error-bg)]" style={{ top: 12 + (failure.line - 1) * 24 }} />}
            <pre aria-hidden="true" className="relative text-[var(--code-text)] pointer-events-none" style={{ ...TEXT, background: "transparent" }} dangerouslySetInnerHTML={{ __html: highlightCode(code, lang.id) + "\n" }} />
            <textarea
              ref={area}
              value={code}
              disabled={disabled}
              readOnly={readOnly}
              // Le clavier du site remplace celui du téléphone ; le clavier d'un ordinateur continue de marcher.
              inputMode="none"
              onFocus={() => {
                if (closing.current) clearTimeout(closing.current);
                if (!readOnly) setKeyboard(true);
              }}
              onBlur={() => { closing.current = setTimeout(() => setKeyboard(false), 150); }}
              onClick={reveal}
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

      {/* Ce qui s'est affiché avant l'erreur, puis le message exact du langage. */}
      {failure && run?.output && <pre className={OUTPUT}>{run.output}</pre>}
      {failure && (
        <div role="alert" className="px-3 py-2 text-[var(--code-error)] bg-[var(--code-error-bg)]">
          <p className="m-0 text-sm font-bold">{failure.message}</p>
          {failure.detail && <pre className="m-0 mt-1 p-0 bg-transparent text-[var(--code-error)] font-mono text-sm whitespace-pre-wrap break-words max-h-48 overflow-auto">{failure.detail}</pre>}
        </div>
      )}
      {run?.unavailable && <p role="alert" className="m-0 px-3 py-2 text-sm text-[var(--code-error)]">Impossible de lancer le programme, réessaie.</p>}
      {/* Rien à signaler : seul ce que le programme affiche apparaît. */}
      {run && !run.failed && run.text && (
        <pre className={OUTPUT}>{run.text}</pre>
      )}
      {footer}
    </div>
    {keyboard && !disabled && (
      // preventDefault : toucher le clavier ne doit pas quitter la zone de code.
      <div onMouseDown={(e) => e.preventDefault()}>
        <CustomMathKeyboard config={CODE_KEYBOARD} initialTabId="abc" visible onKey={press} onClose={() => { setKeyboard(false); area.current?.blur(); }} />
        <div aria-hidden="true" className="h-64" />
      </div>
    )}
    </>
  );
}
