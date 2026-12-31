"use client";
import GlassCheckbox from "@/components/ui/GlassCheckbox";
import LoaderDots from "@/components/LoaderDots";
import type { Exercise } from "@/components/admin/CourseBuilder";
import { renderLatexInHTML } from "@/lib/katexLoader";
import { renderMathGraphPlaceholders } from "@/lib/lazyMathGraph";
import { useState, useEffect, useRef, useContext } from "react";
import { LessonMemoryContext, type LessonMemory } from "@/components/viewers/lessonMemory";
import { PencilLine, Lightbulb, Keyboard, Pencil } from "lucide-react";
import { fetchMiniComment } from "@/lib/miniComment";
import GlassButton from "@/components/ui/GlassButton";
import { formatMethodBlocks } from "@/lib/methodSteps";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import CodeEditor from "@/components/viewers/CodeEditor";
import { isCodeQuestion } from "@/lib/codeEditing";
import { judgeRun, plainCode } from "@/lib/judgeCode";
import { codeLanguage, guessLanguage } from "@/lib/codeLanguages";
import { runCode } from "@/lib/runCode";
import { parseSandbox } from "@/lib/parseSandbox";
import type { PythonRun } from "@/lib/pyodideInteractive";
import DrawingCanvas from "@/components/DrawingCanvas";
import MathInput from "@/components/MathInput";
import AnswerFeedback from "@/components/viewers/AnswerFeedback";


// ─── Inline Mini-Exercises ──────────────────────────────────────────────────
export interface ExerciseState {
  input: string;
  attempts: number;
  status: "idle" | "correct" | "wrong" | "revealed" | "grading" | "unavailable";
  showHint: boolean;
  feedback?: string;
  mode: "text" | "draw";
}


// Découpe le HTML d'une leçon autour des placeholders
// <div class="lesson-exercise" data-exercise-id="ex-1"></div> insérés par l'IA,
// et des checklists <ul class="course-checklist">...</ul> (bilans de thème),
// pour insérer le mini-exercice interactif ou la checklist cochable
// correspondante à cet endroit précis.
export function renderLessonContentWithInlineExercises(
  content: string,
  exercises: Exercise[],
  lessonId: string,
  level?: string,
  onChecklistStatusChange?: (complete: boolean) => void
) {
  content = formatMethodBlocks(content);
  const regex = /<div[^>]*class="[^"]*lesson-exercise[^"]*"[^>]*data-exercise-id="([^"]*)"[^>]*>\s*<\/div>|<ul[^>]*class="[^"]*course-checklist[^"]*"[^>]*>([\s\S]*?)<\/ul>|<figure[^>]*class="[^"]*course-figure-algo-sandbox[^"]*"[^>]*>([\s\S]*?)<\/figure>/g;
  const parts: { html?: string; exerciseId?: string; checklistHtml?: string; sandboxHtml?: string }[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) parts.push({ html: content.slice(lastIndex, match.index) });
    if (match[1] !== undefined) parts.push({ exerciseId: match[1] });
    else if (match[2] !== undefined) parts.push({ checklistHtml: match[2] });
    else parts.push({ sandboxHtml: match[3] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) parts.push({ html: content.slice(lastIndex) });
  if (parts.length === 0) parts.push({ html: content });

  let exerciseCount = 0;
  let checklistCount = 0;
  let sandboxCount = 0;
  return parts.map((part, idx) => {
    if (part.exerciseId) {
      const ex = exercises.find((e) => e.id === part.exerciseId);
      if (!ex) return null;
      exerciseCount++;
      return (
        <InlineMiniExercises
          key={`ex-${idx}`}
          lessonId={lessonId}
          exercises={[ex]}
          level={level}
          compact
          startNumber={exerciseCount}
        />
      );
    }
    if (part.checklistHtml !== undefined) {
      const items = [...part.checklistHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1].trim());
      if (items.length === 0) return null;
      checklistCount++;
      return (
        <InteractiveChecklist
          key={`${lessonId}-checklist-${checklistCount}`}
          checklistId={`${lessonId}-checklist-${checklistCount}`}
          items={items}
          onStatusChange={onChecklistStatusChange}
        />
      );
    }
    if (part.sandboxHtml !== undefined) {
      sandboxCount++;
      return <CourseSandbox key={`${lessonId}-sandbox-${sandboxCount}`} id={`${lessonId}-${sandboxCount}`} {...parseSandbox(part.sandboxHtml)} />;
    }
    const html = (part.html || "").trim();
    if (!html) return null;
    return (
      <div
        key={`html-${idx}`}
        dangerouslySetInnerHTML={{ __html: renderLatexInHTML(renderMathGraphPlaceholders(part.html || "")) }}
      />
    );
  });
}


// ─── Programme d'exemple d'un cours ────────────────────────────────────────
/** Même éditeur que les mini-exercices de code, avec la légende de la figure. */
function CourseSandbox({ id, code, language, readOnly, caption }: { id: string } & ReturnType<typeof parseSandbox>) {
  const memory = useContext(LessonMemoryContext);
  const [value, setValue] = useState(() => (!readOnly && memory?.read<{ code: string }>(`sb:${id}`)?.code) || code);
  return (
    <figure className="not-prose m-0">
      <CodeEditor
        language={language}
        readOnly={readOnly}
        // Un exemple de cours prend juste la place de ses lignes (et une de plus pour essayer).
        minLines={code.split("\n").length + 1}
        value={value}
        ariaLabel={caption || "Programme d'exemple"}
        onChange={(next) => {
          setValue(next);
          memory?.write(`sb:${id}`, { code: next });
        }}
      />
      {caption && <figcaption className="mt-2 text-center text-sm text-gray-500" dangerouslySetInnerHTML={{ __html: renderLatexInHTML(caption) }} />}
    </figure>
  );
}


// ─── Checklist interactive "Je sais faire" ─────────────────────────────────
// Remplace les puces d'un <ul class="course-checklist"> par de vraies cases
// à cocher. Prévient le parent (via onStatusChange) dès que tout est coché,
// pour débloquer "Terminer le cours" sur la dernière leçon d'un bilan.
export function InteractiveChecklist({
  checklistId,
  items,
  onStatusChange,
}: {
  checklistId: string;
  items: string[];
  onStatusChange?: (complete: boolean) => void;
}) {
  const memory = useContext(LessonMemoryContext);
  const [checked, setChecked] = useState<Set<number>>(() => new Set(memory?.read<{ checked: number[] }>(`cl:${checklistId}`)?.checked));

  useEffect(() => {
    onStatusChange?.(checked.size >= items.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checked, items.length]);

  const toggle = (index: number) => {
    const next = new Set(checked);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setChecked(next);
    memory?.write(`cl:${checklistId}`, { checked: [...next], done: next.size >= items.length });
  };

  const allChecked = checked.size >= items.length;

  return (
    <div className="rounded-xl border border-[rgba(197,161,72,0.3)] bg-[var(--greek-cream)]/60 p-4 space-y-2">
      {items.map((item, index) => {
        const isChecked = checked.has(index);
        return (
          <label
            key={`${checklistId}-${index}`}
            className="flex items-start gap-3 cursor-pointer select-none py-1"
          >
            <GlassCheckbox
              checked={isChecked}
              onChange={() => toggle(index)}
              className="mt-0.5"
            />
            <span
              className={isChecked ? "text-gray-500 line-through" : "text-[var(--greek-blue)]"}
              dangerouslySetInnerHTML={{ __html: renderLatexInHTML(item) }}
            />
          </label>
        );
      })}
      {!allChecked && (
        <p className="text-xs text-[var(--greek-blue)]/60 pt-1">
          Coche chaque ligne une fois que tu sais le faire pour terminer le cours.
        </p>
      )}
    </div>
  );
}


export interface InlineMiniExercisesProps {
  lessonId: string;
  exercises: Exercise[];
  level?: string;
  compact?: boolean;
  title?: string;
  startNumber?: number;
}


const blankState = (): ExerciseState => ({ input: "", attempts: 0, status: "idle", showHint: false, feedback: undefined, mode: "text" });

function restoreStates(memory: LessonMemory | null, lessonId: string, exercises: Exercise[]) {
  return Object.fromEntries(exercises.map((ex) => [ex.id, { ...blankState(), ...memory?.read<Partial<ExerciseState>>(`ex:${lessonId}:${ex.id}`) }]));
}

export function InlineMiniExercises({ lessonId, exercises, level, compact, title, startNumber }: InlineMiniExercisesProps) {
  const memory = useContext(LessonMemoryContext);
  const [states, setStates] = useState<Record<string, ExerciseState>>(() => restoreStates(memory, lessonId, exercises));
  const containerRef = useRef<HTMLDivElement>(null);

  // Autre leçon : on reprend ce qui y avait été fait.
  useEffect(() => {
    setStates(restoreStates(memory, lessonId, exercises));
  }, [lessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mémorise réponses et verdicts (pas une correction en cours, ni un dessin : trop lourd).
  useEffect(() => {
    if (!memory) return;
    for (const ex of exercises) {
      const s = states[ex.id];
      if (!s || (!s.input && s.status === "idle")) continue;
      const key = `ex:${lessonId}:${ex.id}`;
      const value = { ...s, input: s.input.startsWith("data:") ? "" : s.input, status: s.status === "grading" || s.status === "unavailable" ? "idle" : s.status };
      if (JSON.stringify(memory.read(key)) !== JSON.stringify(value)) memory.write(key, value);
    }
  }, [states]); // eslint-disable-line react-hooks/exhaustive-deps -- seule une saisie ou une correction déclenche l'écriture

  // Render KaTeX inside questions / explanations when content changes
  useEffect(() => {
    if (!containerRef.current) return;
    // renderLatexInHTML is already applied via dangerouslySetInnerHTML below — nothing more to do
  }, [states]);

  const updateState = (id: string, patch: Partial<ExerciseState>) => {
    setStates((prev) => ({
      ...prev,
      [id]: { ...prev[id], ...patch },
    }));
  };

  const handleVerify = async (ex: Exercise) => {
    const state = states[ex.id];
    if (!state) return;
    updateState(ex.id, { status: "grading", feedback: undefined });
    try {
      const resp = await fetch("/api/child/grade-mini-exercise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: memory?.courseId,
          question: ex.question,
          answer: ex.answer,
          studentAnswer: state.input,
          level: level,
        }),
      });
      const result = await resp.json();
      // Refus du serveur (session expirée, quota, contenu fermé) : ce n'est pas une réponse fausse.
      if (!resp.ok && !result.unavailable) {
        updateState(ex.id, { status: "unavailable", feedback: resp.status === 401 ? "Ta connexion a expiré : recharge la page." : result.error || "Correction indisponible, réessaie." });
        return;
      }
      if (result.unavailable) {
        // Panne d'infra, pas une vraie réponse fausse : ne pas pénaliser
        // l'élève (pas d'incrément d'attempts, réponse conservée).
        updateState(ex.id, { status: "unavailable", feedback: result.feedback });
        return;
      }
      if (result.is_correct) {
        updateState(ex.id, { status: "correct", feedback: result.feedback });
      } else {
        const attempts = state.attempts + 1;
        // 2 échecs d'affilée : on propose directement la réponse plutôt que
        // de laisser l'élève retenter indéfiniment.
        // En code, chaque essai est normal : la solution n'apparaît que si l'élève la demande.
        if (attempts >= 2 && !(ex.code ?? isCodeQuestion(ex.question, ex.answer))) {
          updateState(ex.id, { status: "revealed", attempts, feedback: result.feedback });
        } else {
          updateState(ex.id, { status: "wrong", attempts, feedback: result.feedback });
        }
        // Verdict et réponse de base déjà affichés : le mini commentaire de l'IA arrive juste après, quand il y en a un.
        void fetchMiniComment(result.comment_token).then((comment) => {
          if (comment) setStates((prev) => (prev[ex.id]?.attempts === attempts && prev[ex.id]?.status !== "idle" ? { ...prev, [ex.id]: { ...prev[ex.id], feedback: comment } } : prev));
        });
      }
    } catch {
      updateState(ex.id, {
        status: "unavailable",
        feedback: "Correction indisponible, réessaie.",
      });
    }
  };

  // Code : « Exécuter » corrige aussi. Le verdict vient de ce que le programme affiche.
  const handleRun = async (ex: Exercise, shown: PythonRun) => {
    const state = states[ex.id];
    if (!state || shown.unavailable) return;
    const lang = codeLanguage(ex.language ?? guessLanguage(ex.question, ex.answer));
    if (!lang.runnable) return handleVerify(ex);
    const right = await judgeRun(ex.answer, state.input, shown, (code, replay) => runCode(lang.id, code, replay));
    if (right === null) return handleVerify(ex);
    const attempts = right ? state.attempts : state.attempts + 1;
    updateState(ex.id, { status: right ? "correct" : "wrong", attempts, feedback: undefined });
  };

  const handleRetry = (id: string) => {
    updateState(id, { status: "idle", input: "", mode: "text" });
  };

  const handleToggleHint = (id: string) => {
    const s = states[id];
    updateState(id, { showHint: !s?.showHint });
  };

  return (
    <div ref={containerRef} className={compact ? "" : "mt-12 pt-8 border-t border-[rgba(197,161,72,0.25)]"}>
      {!compact && (
        <h2
          className="text-2xl font-bold mb-6 flex items-center gap-3 font-[family-name:var(--font-display)]"
          style={{ color: "var(--greek-blue)" }}
        >
          <PencilLine className="w-7 h-7" style={{ color: "var(--greek-gold)" }} />
          <span>{title || "Mini-exercices"}</span>
        </h2>
      )}

      <div className="space-y-4">
        {exercises.map((ex, idx) => {
          const s = states[ex.id] || {
            input: "",
            attempts: 0,
            status: "idle" as const,
            showHint: false,
            mode: "text" as const,
          };
          const isCorrect = s.status === "correct";
          const isWrong = s.status === "wrong";
          const isRevealed = s.status === "revealed";
          const isGrading = s.status === "grading";
          const isUnavailable = s.status === "unavailable";
          // Mini-exercice de code : la consigne et l'éditeur, sans clavier maths ni dessin.
          const codey = ex.code ?? isCodeQuestion(ex.question, ex.answer);

          return (
            <div
              key={ex.id}
              data-mini-exercise
              className={`bg-white rounded-2xl ${codey ? "p-3 md:p-5 overflow-hidden" : "p-5"} border border-gray-200 shadow-sm transition-all`}
              style={{
                borderColor: isCorrect
                  ? "var(--greek-gold)"
                  : isWrong
                  ? "#fecaca"
                  : "#e5e7eb",
              }}
            >
              <div className="flex items-start gap-3 mb-4">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0"
                  style={{
                    background: "var(--greek-blue)",
                    color: "#fff",
                  }}
                >
                  {(startNumber ?? 1) + idx}
                </div>
                <div className="flex-1">
                  <div
                    className="text-gray-800 leading-relaxed"
                    dangerouslySetInnerHTML={{
                      __html: renderLatexInHTML(ex.question),
                    }}
                  />
                </div>
              </div>

              {/* Hint toggle */}
              {ex.hint && !isCorrect && !isRevealed && (
                <div className="mb-3">
                  <GlassButton
                    onClick={() => handleToggleHint(ex.id)}
                    variant="outline"
                    size="sm"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    {s.showHint ? "Masquer l'indice" : "Indice"}
                  </GlassButton>
                  {s.showHint && (
                    <div
                      className="mt-2 px-4 py-2.5 rounded-lg text-sm"
                      style={{
                        background: "rgba(197,161,72,0.08)",
                        color: "#92400e", // couleur reprise par le mode sombre (globals.css)
                      }}
                      dangerouslySetInnerHTML={{
                        __html: renderLatexInHTML(ex.hint),
                      }}
                    />
                  )}
                </div>
              )}

              {codey && (
                <div className="-mx-3 -mb-3 md:-mx-5 md:-mb-5" data-exercise-answer-block>
                  <CodeEditor
                    flush
                    language={ex.language ?? guessLanguage(ex.question, ex.answer)}
                    disabled={isGrading}
                    value={s.input.startsWith("data:image") ? "" : s.input}
                    // Modifier le programme efface l'ancien verdict.
                    onChange={(code) => updateState(ex.id, { input: code, status: "idle", feedback: undefined })}
                    onRun={(run) => handleRun(ex, run)}
                    footer={isGrading || isCorrect || isWrong || isRevealed || isUnavailable ? (
                      <div className="p-3">
                        {isGrading ? (
                          <div className="flex items-center gap-2 text-sm text-[var(--code-text)]"><LoaderDots /><span>Correction...</span></div>
                        ) : (
                          <>
                            <AnswerFeedback
                              kind={isCorrect ? "correct" : isWrong ? "wrong" : isRevealed ? "revealed" : "unavailable"}
                              feedback={s.feedback}
                              tryAgain={isWrong}
                            />
                            {isWrong && s.attempts >= 2 && (
                              <GlassButton onClick={() => updateState(ex.id, { status: "revealed" })} variant="outline" size="sm" className="mt-2">
                                <Lightbulb className="w-3.5 h-3.5" />
                                Voir la correction
                              </GlassButton>
                            )}
                            {isRevealed && (
                              <div className="mt-2 text-xs font-semibold text-[var(--code-gutter)]">
                                Une solution possible
                                <pre className="m-0 mt-1 rounded-lg bg-[var(--code-out)] p-3 font-mono text-sm font-normal text-[var(--code-text)] whitespace-pre overflow-x-auto overflow-y-hidden">{plainCode(ex.answer)}</pre>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    ) : null}
                  />
                </div>
              )}

              {/* Input + verify */}
              {!codey && !isCorrect && !isRevealed && (
                <div className="flex flex-col gap-2" data-exercise-answer-block>
                  {/* Mode toggle */}
                  <div className="flex justify-end mb-1">
                    <GlassSegmentedControl
                      size="sm"
                      options={[
                        {
                          id: "text",
                          label: (
                            <span className="flex items-center gap-1">
                              <Keyboard className="w-3 h-3" /> Clavier
                            </span>
                          ),
                        },
                        {
                          id: "draw",
                          label: (
                            <span className="flex items-center gap-1">
                              <Pencil className="w-3 h-3" /> Dessin
                            </span>
                          ),
                        },
                      ]}
                      value={s.mode === "draw" ? "draw" : "text"}
                      onChange={(mode) => updateState(ex.id, { mode: mode as "text" | "draw" })}
                    />
                  </div>

                  {s.mode === "draw" ? (
                    <DrawingCanvas
                      disabled={isGrading}
                      initialData={s.input}
                      onChange={(data) => updateState(ex.id, { input: data })}
                    />
                  ) : (
                    <MathInput
                      value={s.input.startsWith("data:image") ? "" : s.input}
                      disabled={isGrading}
                      onChange={(latex) => {
                        updateState(ex.id, { input: latex });
                        // Visibilité live pour "Calia en classe" (CaliaSceneDemo) —
                        // même convention que educalcul:ai-question : un simple
                        // CustomEvent global, pas de store/contexte partagé.
                        window.dispatchEvent(new CustomEvent("educalcul:exercise-input", {
                          detail: { exerciseId: ex.id, question: ex.question, value: latex },
                        }));
                      }}
                      placeholder="Ta réponse..."
                      className="w-full min-h-[48px] px-2 glass-field rounded-xl text-gray-800"
                      level={level}
                    />
                  )}

                  <GlassButton
                    onClick={() => handleVerify(ex)}
                    disabled={!s.input.trim() || isGrading}
                    variant="navy"
                    size="sm"
                    className="self-start min-w-[150px]"
                  >
                    {isGrading ? (
                      <>
                        <LoaderDots />
                        <span>Correction...</span>
                      </>
                    ) : (
                      "Vérifier"
                    )}
                  </GlassButton>
                </div>
              )}

              {/* Retour de correction : même carte que dans les exercices et les quiz */}
              {!codey && (isUnavailable || isWrong || isCorrect || isRevealed) && (
                <div className="mt-3 space-y-2">
                  <AnswerFeedback
                    kind={isCorrect ? "correct" : isWrong ? "wrong" : isRevealed ? "revealed" : "unavailable"}
                    feedback={s.feedback}
                    correctAnswer={isRevealed ? ex.answer : undefined}
                    tryAgain={isWrong}
                  />
                  {(isWrong || isRevealed) && (
                    <GlassButton onClick={() => handleRetry(ex.id)} variant={isWrong ? "danger" : "outline"} size="sm">
                      {isWrong ? "Réessayer" : "Réessayer cet exercice"}
                    </GlassButton>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
