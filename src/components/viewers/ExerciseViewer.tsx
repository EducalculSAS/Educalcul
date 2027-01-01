"use client";
/* eslint-disable @next/next/no-img-element -- images à adresse libre ou data: saisies par l'admin (miniatures, aperçus, énoncés) : next/image ne peut pas les optimiser */

import { MULTIPLE_HINT } from "@/lib/multipleChoice";
import { plainMath } from "@/lib/plainMath";
import GlassChoice from "@/components/ui/GlassChoice";
import CheckMark from "@/components/ui/CheckMark";
import MathText from "@/components/MathText";
import { isVirtualExercise, useExerciseProgress } from "@/components/viewers/useExerciseProgress";
import LoaderDots from "@/components/LoaderDots";
import { useInlineTextVerify } from "@/components/viewers/useInlineTextVerify";
import { gradeAnswers } from "@/components/viewers/gradeAnswers";
import { useExerciseLayout } from "@/components/viewers/useExerciseLayout";
import { answerList, type AnswerMap, type AnswerValue } from "@/types/answers";
import { extractExerciseContent } from "@/lib/exerciseContextText";
import AnswerFeedback from "@/components/viewers/AnswerFeedback";
import { useState, useEffect, useRef, useMemo } from "react";
import { ArrowRight, ArrowLeft, AlertTriangle, Lock, Lightbulb } from "lucide-react";
import type { Page, Block } from "@/components/admin/ExerciseBuilder";
import FigureInputs from "@/components/viewers/FigureInputs";
import SlotHtml from "@/components/viewers/SlotHtml";
import { tokenizeSlots } from "@/lib/blankSlots";
import { supabase } from "@/lib/supabaseClient";
import { useAITutor } from "@/contexts/AITutorContext";
import { renderLatexInHTML } from "@/lib/katexLoader";
import { renderMathGraphPlaceholders, enhanceMathGraphs, useMathGraphReady } from "@/lib/lazyMathGraph";
import type { MathInputHandle } from "@/components/MathInput";
import { subscribeMathKeyboardVisibility } from "@/lib/mathKeyboardVisibility";
import type { GlassTone } from "@/components/ui/GlassChoice";
import GlassButton from "@/components/ui/GlassButton";
import ViewerCloseButton from "@/components/viewers/ViewerCloseButton";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { useCaliaFloor } from "@/lib/caliaFloor";
import GlassIconButton from "@/components/ui/GlassIconButton";
import "katex/dist/katex.min.css";
import { passThreshold } from "@/lib/scorePercent";
import { attemptNotice, isRecovered } from "@/lib/attemptNote";
import { plural } from "@/lib/plural";
import { blockMaxPoints, itemTotal } from "@/lib/exerciseScoring";
import { fetchMiniComment } from "@/lib/miniComment";
import ReadAloudButton from "@/components/ReadAloudButton";
import { OrderingDragList, MatchingDragList, CategorizeDragList, NumberLinePoint } from "@/components/viewers/ExerciseDragLists";

import AdminReviewPanel from "@/components/viewers/blocks/AdminReviewPanel";
import ImpossibleSearchAnswer from "@/components/viewers/blocks/ImpossibleSearchAnswer";
import CodingAnswer from "@/components/viewers/blocks/CodingAnswer";
import ClickErrorAnswer from "@/components/viewers/blocks/ClickErrorAnswer";
import TextInputAnswer from "@/components/viewers/blocks/TextInputAnswer";
import { gradedTotal, ungradedCount } from "@/lib/ungraded";
import ExerciseResultScreen from "@/components/viewers/blocks/ExerciseResultScreen";
import { attemptOrder } from "@/lib/seededShuffle";
import type { SavedAttempt } from "@/types/attempts";
/** Aperçu admin ou séance « à revoir » : rien n'est enregistré comme tentative de cet exercice. */

/** Ce que le serveur dévoile d'un bloc une fois la réponse soumise (bonne réponse, trous, paires, ordre, catégories). */
export type RevealInfo = Pick<Block, "correctAnswer" | "blanks" | "pairs" | "items" | "categoryItems"> & { ungraded?: boolean };

export interface ExerciseViewerProps {
  exercise: {
    id?: string;
    title: string;
    description?: string | null;
    content_json: Page[] | null;
    grading_type?: "auto" | "ai" | "manual";
    level?: string;
    type?: string;
    difficulty_level?: string;
    course_id?: string | number | null;
    courses?: { title?: string; subject?: string; level?: string } | null;
    min_score_percent?: number | null;
    max_attempts?: number | null;
    time_limit_minutes?: number | null;
  };
  /** `attempt` : l'essai tel que le serveur l'a enregistré (compte ou entraînement). */
  onComplete?: (score: number, totalPoints: number, saved?: SavedAttempt) => void;
  /** Rattrapage proposé par la page pour un contenu déjà raté. */
  recovery?: SavedAttempt["recovery"];
  /** Essais déjà terminés avant celui-ci : les choix changent d'ordre à chaque fois. */
  attemptNumber?: number;
  onBack?: () => void;
  /** Affiché sous une barre qui porte déjà le titre et la croix : pas de second bouton retour ni de titre répété. */
  embedded?: boolean;
  reviewMode?: boolean;
  /** Force le démarrage d'une nouvelle tentative (ignore la progression précédemment terminée) */
  forceNewAttempt?: boolean;
  /** Meilleur score (%) déjà obtenu lors de tentatives précédentes */
  bestScorePercent?: number;
  /** Ouvre directement la correction (revue détaillée) au lieu de l'écran de fin */
  openCorrection?: boolean;
  /** « Refaire l'exercice » depuis l'écran de fin : repart de zéro, la fin de cette nouvelle partie compte comme un essai de plus. */
  onRestart?: () => void;
  /** Plus d'essai disponible (limite de tentatives de l'exercice atteinte) : le bouton « Refaire » est grisé. */
  restartBlocked?: boolean;
  initialProgress?: {
    answers?: AnswerMap;
    submittedBlocks?: string[];
    results?: Record<string, boolean>;
    aiFeedback?: Record<string, string>;
    revealed?: Record<string, RevealInfo>;
    score?: number;
    blockModes?: Record<string, "text" | "draw">;
    /** Commentaire/réponse corrigée laissés par un admin sur cette tentative
     * (revue admin — voir /admin/users/attempt-review) : affichés en lecture
     * même hors mode admin, pour que l'élève les voie sur SA propre page de
     * correction. */
    adminComments?: Record<string, string>;
    adminEditedAnswers?: AnswerMap;
  } | null;
  /** Présent uniquement sur l'écran de revue admin (reviewMode est aussi vrai
   * dans ce cas) : ajoute, sous chaque question déjà affichée en lecture
   * seule, un champ de commentaire et un bouton pour corriger la réponse
   * enregistrée de l'élève. Purement additif — sans ce prop, reviewMode se
   * comporte exactement comme avant (écran élève). */
  adminMode?: {
    onComment: (blockId: string, text: string) => void;
    onEditAnswer: (blockId: string, value: AnswerValue) => void;
    /** Correction manuelle : compter la réponse juste ou fausse (exercices). */
    onVerdict?: (blockId: string, correct: boolean) => void;
    saving?: boolean;
  };
}

export default function ExerciseViewer({
  exercise,
  onComplete,
  onBack,
  embedded = false,
  reviewMode,
  forceNewAttempt,
  bestScorePercent,
  openCorrection,
  onRestart,
  restartBlocked,
  initialProgress,
  adminMode,
  attemptNumber = 0,
  recovery,
}: ExerciseViewerProps) {
  // Calia se pose au-dessus de la barre « Précédent / Suivant » au lieu de la recouvrir.
  const caliaFloorRef = useCaliaFloor();
  const [order] = useState(attemptNumber);
  const [saved, setSaved] = useState<SavedAttempt>({ recovery });
  // Un point par élément pour les associations / catégories / trous (voir lib/exerciseScoring).
  const pages = useMemo(
    () =>
      (exercise.content_json || []).map((page) => ({
        ...page,
        blocks: (page.blocks || []).map((b) => (itemTotal(b) > 1 ? { ...b, points: blockMaxPoints(b) } : b))
          .map((b) => (b.options && b.type !== "true_false" && b.type !== "fill_in_the_blank" ? { ...b, options: attemptOrder(b.options, b.id, order) } : b)),
      })) as Page[],
    [exercise.content_json, order],
  );
  const { pageContext, setPageContext } = useAITutor();

  const { screens, shuffledRightOptions, shuffledOrderingItems, shuffledCategorizeItems } = useExerciseLayout(pages, exercise.id, order);

  // Position/réponses/score : plus de repli localStorage — tout vient du
  // serveur (effet "Charge la progression..." plus bas), avec un bref flash
  // à l'état vide le temps du premier chargement.
  const [currentScreenIndex, setCurrentScreenIndex] = useState(0);
  // Coups de pouce déjà demandés, par question.
  const [hintsShown, setHintsShown] = useState<Record<string, number>>({});

  const [answers, setAnswers] = useState<AnswerMap>(() => (reviewMode ? initialProgress?.answers : undefined) || {});
  const mathfieldRefs = useRef<Record<string, MathInputHandle | null>>({});
  const [submittedBlocks, setSubmittedBlocks] = useState<Set<string>>(
    () => new Set((reviewMode ? initialProgress?.submittedBlocks : undefined) || [])
  );
  const [results, setResults] = useState<Record<string, boolean>>(() => (reviewMode ? initialProgress?.results : undefined) || {});
  const [aiFeedback, setAiFeedback] = useState<Record<string, string>>(() => (reviewMode ? initialProgress?.aiFeedback : undefined) || {});
  // Réponse correcte, révélée par le serveur uniquement après soumission de
  // chaque bloc — jamais présente dans le contenu initial envoyé à l'élève.
  const [revealed, setRevealed] = useState<Record<string, RevealInfo>>(() => (reviewMode ? initialProgress?.revealed : undefined) || {});
  const [score, setScore] = useState(() => (reviewMode ? initialProgress?.score : undefined) || 0);
  const [exerciseCompleted, setExerciseCompleted] = useState(() => (reviewMode ? true : false));
  const [showReview, setShowReview] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [gradingError, setGradingError] = useState<string | null>(null);


  const { inlineText, setInlineText, verifyTextBlock } = useInlineTextVerify(exercise, answers);
  const [blockModes, setBlockModes] = useState<Record<string, "text" | "draw">>(() => (reviewMode ? initialProgress?.blockModes : undefined) || {});

  // Nouvelle tentative : rien à effacer localement (plus de localStorage) —
  // le prochain chargement serveur ne trouvera simplement pas de progression
  // pour cette tentative.
  useEffect(() => {
    if (!forceNewAttempt) return;
    setExerciseCompleted(false);
    setAnswers({});
    setSubmittedBlocks(new Set());
    setResults({});
    setAiFeedback({});
    setRevealed({});
    setScore(0);
    setBlockModes({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [adminComments] = useState<Record<string, string>>(() => initialProgress?.adminComments || {});
  const [adminEditedAnswers] = useState<AnswerMap>(() => initialProgress?.adminEditedAnswers || {});
  const { saveTimeSpent, timeTotal, restored } = useExerciseProgress({
    exerciseId: exercise.id, reviewMode, forceNewAttempt, openCorrection, screenCount: screens.length,
    state: { answers, submittedBlocks, results, aiFeedback, revealed, score, exerciseCompleted, blockModes, currentScreenIndex, hintsShown, inlineText },
    restore: { setAnswers, setSubmittedBlocks, setResults, setAiFeedback, setRevealed, setScore, setExerciseCompleted, setBlockModes, setCurrentScreenIndex, setShowReview, setHintsShown, setInlineText },
    onStart: () => saveProgress('in_progress', 0),
    onHistory: (history) => setSaved((s) => ({ ...s, notice: attemptNotice(history), recovered: isRecovered(history) })),
  });

  const currentScreen = screens[currentScreenIndex];
  const mainScrollRef = useRef<HTMLDivElement>(null);
  const footerHidden = useHideOnScroll(mainScrollRef, [currentScreenIndex]);

  // Initialize AI Tutor context when viewer mounts
  useEffect(() => {
    if (!exercise.title) return;

    let questionText = extractExerciseContent(exercise.content_json);

    // Fallback to description
    if (!questionText && exercise.description) {
      questionText = exercise.description;
    }

    const newContext = {
      page: "exercise_detail" as const,
      exerciseTitle: exercise.title,
      exerciseQuestion: questionText.slice(0, 1000),
      exerciseDifficulty: exercise.difficulty_level || exercise.level || "moyen",
      exerciseType: exercise.type || "standard",
      courseTitle: exercise.courses?.title,
      courseSubject: exercise.courses?.subject || "Mathématiques",
      courseLevel: exercise.courses?.level || exercise.level,
    };

    setPageContext(newContext);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dépendances volontairement limitées : l'effet ne doit se relancer que sur son déclencheur
  }, [exercise.id, exercise.title, setPageContext]);

  // Update AI Tutor context with current student answers
  useEffect(() => {
    const answerSummary = Object.entries(answers)
      .map(([, answer]) => {
        if (typeof answer === "string" && answer.length > 0) {
          return answer;
        } else if (Array.isArray(answer) && answer.length > 0) {
          return answer.join(", ");
        }
        return null;
      })
      .filter((a): a is string => a !== null)
      .join(" | ");

    if (answerSummary) {
      setPageContext({
        ...pageContext,
        userAnswer: answerSummary.slice(0, 500), // Limit to 500 chars for API
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dépendances volontairement limitées : l'effet ne doit se relancer que sur son déclencheur
  }, [answers, setPageContext]);

  // Dynamic progress tracking
  /** Barème de la copie, sans les questions non notées. */
  const notedTotal = (rev = revealed) => gradedTotal(pages.flatMap((p) => p.blocks).map((b) => ({ key: b.id, points: b.points || 0 })), rev);

  const saveProgress = async (status: 'in_progress' | 'completed', currentScore: number, scorePercent?: number, passed?: boolean, gradedPoints = notedTotal(), detail?: Record<string, unknown>): Promise<SavedAttempt | undefined> => {
    const isPreview = isVirtualExercise(exercise.id);
    if (isPreview) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    const totalPoints = gradedPoints;

    try {
      const res = await fetch("/api/child/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "exercise",
          userId: session.user.id,
          itemId: exercise.id,
          score: currentScore,
          totalPoints,
          status,
          scorePercent,
          passed,
          detail,
          recover: new URLSearchParams(window.location.search).get("rattrape"),
        })
      });
      return (await res.json()) as SavedAttempt;
    } catch (e) {
      console.error("Failed to save progress", e);
      return undefined;
    }
  };



  // Tant qu'un clavier mathématique est ouvert, on ajoute de la place en bas
  // du contenu défilable — sinon une question tout en bas de la page n'a
  // nulle part où défiler pour dégager son champ de réponse au-dessus du
  // clavier fixe (même fix que CourseViewer, voir son commentaire).
  const [mathKeyboardOpen, setMathKeyboardOpen] = useState(false);
  useEffect(() => subscribeMathKeyboardVisibility(setMathKeyboardOpen), []);

  // Visibility control to prevent flicker
  const [contentVisible, setContentVisible] = useState(false);
  useEffect(() => {
    setContentVisible(false);
    const timer = setTimeout(() => setContentVisible(true), 150);
    return () => clearTimeout(timer);
  }, [currentScreenIndex]);

  // Scroll back to top when changing page
  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    // Lecteur intégré dans une page (démo de la page Offres) : on ne fait défiler que le lecteur, jamais la page.
    if (String(exercise.id) !== "demo") window.scrollTo({ top: 0, behavior: "auto" });
  }, [currentScreenIndex, exercise.id]);

  const graphReady = useMathGraphReady();
  // Rend les graphiques interactifs après affichage de la page
  useEffect(() => {
    const t = setTimeout(() => enhanceMathGraphs(document.body), 200);
    return () => clearTimeout(t);
  }, [currentScreenIndex, contentVisible, graphReady]);

  const handleBlockAnswerChange = (blockId: string, value: AnswerValue) => {
    if (submittedBlocks.has(blockId)) return;
    const inlineStatus = inlineText[blockId]?.status;
    if (inlineStatus === "correct" || inlineStatus === "revealed") return;
    setAnswers((prev) => ({ ...prev, [blockId]: value }));
  };

  const validateAllAnswers = async () => {
    setIsValidating(true);
    setGradingError(null);
    const graded = await gradeAnswers({ exercise, pages, answers, inlineText });
    if ("error" in graded) {
      setIsValidating(false);
      setGradingError(graded.error);
      return;
    }
    const { newResults, newAiFeedback, newCommentTokens, newRevealed, newSubmitted, totalScore } = graded;

    setResults(newResults);
    setAiFeedback(newAiFeedback);
    // Mini commentaires de l'IA sur les erreurs : ils s'ajoutent à la correction dès qu'ils arrivent.
    Object.entries(newCommentTokens).forEach(([blockId, token]) => {
      void fetchMiniComment(token).then((comment) => {
        if (comment) setAiFeedback((prev) => ({ ...prev, [blockId]: comment }));
      });
    });
    setRevealed(newRevealed);
    setSubmittedBlocks(newSubmitted);
    setScore(totalScore);
    setIsValidating(false);
    setExerciseCompleted(true);
    
    // Save completed progress dynamically (pass threshold computed post-state-set)
    const tp = notedTotal(newRevealed);
    let pct: number;
    if (tp > 0) {
      pct = Math.round((totalScore / tp) * 100);
    } else {
      // Aucun block n'a de points définis : se baser sur le ratio de bonnes réponses
      // pour éviter d'afficher 100% par défaut quel que soit le résultat.
      const gradableCount = Object.keys(newResults).length;
      const correctCount = Object.values(newResults).filter(Boolean).length;
      pct = gradableCount > 0 ? Math.round((correctCount / gradableCount) * 100) : 100;
    }
    const didPass = pct >= passThreshold(exercise.min_score_percent);
    void saveProgress('completed', totalScore, pct, didPass, tp, { answers, results: newResults, revealed: newRevealed, aiFeedback: newAiFeedback, submittedBlocks: [...newSubmitted], exerciseCompleted: true }).then((saved) => {
      setSaved(saved ?? {});
      onComplete?.(totalScore, tp, saved);
    });
  };

  const handleNextPage = () => {
    if (currentScreenIndex < screens.length - 1) {
      setCurrentScreenIndex(currentScreenIndex + 1);
      const container = document.getElementById("exercise-content-container");
      if (container) container.scrollTop = 0;
    }
  };

  const handlePrevPage = () => {
    if (currentScreenIndex > 0) {
      setCurrentScreenIndex(currentScreenIndex - 1);
      const container = document.getElementById("exercise-content-container");
      if (container) container.scrollTop = 0;
    }
  };

  if (!pages.length) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <p>Cet exercice ne contient aucun contenu pour le moment.</p>
      </div>
    );
  }

  if (exerciseCompleted && !reviewMode) {
    const totalPoints = notedTotal();
    const gradable = Object.keys(results).length;
    const percentage = totalPoints > 0
      ? Math.round((score / totalPoints) * 100)
      : gradable > 0 ? Math.round((Object.values(results).filter(Boolean).length / gradable) * 100) : 100;
    const mins = Math.floor(timeTotal / 60);
    const isPreview = isVirtualExercise(exercise.id);
    const threshold = passThreshold(exercise.min_score_percent);
    const manual = exercise.grading_type === "manual";
    const passed = manual || percentage >= threshold;
    const answeredCount = submittedBlocks.size || Object.keys(results).length;

    return (
      <ExerciseResultScreen notice={saved.notice} recovery={saved.recovery} recovered={saved.recovered} passed={passed} manual={manual} exercise={exercise} onRestart={onRestart} restartBlocked={restartBlocked} answeredCount={answeredCount} ungraded={ungradedCount(revealed)} mins={mins} score={score} totalPoints={totalPoints} percentage={percentage} bestScorePercent={bestScorePercent} threshold={threshold} setExerciseCompleted={setExerciseCompleted} setShowReview={setShowReview} setCurrentScreenIndex={setCurrentScreenIndex} isPreview={isPreview} />
    );
  }

  return (
    <div className="relative flex flex-col h-full bg-white overflow-clip border border-[var(--greek-gold)]">
      {/* Header */}
      <div className="bg-[var(--greek-cream)] border-b border-[var(--greek-gold)] px-3 py-2 md:px-6 md:py-4 flex items-center gap-3 justify-between shrink-0">
        <div className="flex items-center gap-3">
          {onBack && !embedded && (
            <GlassIconButton icon={ArrowLeft} onClick={() => { saveTimeSpent(); onBack(); }} color="navy" size="sm" aria-label="Retour" />
          )}
          {!embedded && (
            <h3 className="font-bold font-[family-name:var(--font-display)] text-[var(--greek-blue)]">
              <MathText text={exercise.title} />
            </h3>
          )}
        </div>
        <div className="text-sm font-medium text-[var(--greek-blue)] bg-[var(--greek-blue)]/10 border border-[var(--greek-gold)] px-3 py-1 rounded-full">
          {/* "questions liées" (voir plan) sont les seules à produire plusieurs
              écrans de question, "Étape" communique mieux l'enchaînement que
              "Page" dans ce cas, sans rien changer au fonctionnement. */}
          {screens.length > 1 ? "Étape" : "Page"} {currentScreenIndex + 1} / {screens.length}
        </div>
        <ViewerCloseButton />
      </div>

      {/* Content */}
      <div
        id="exercise-content-container"
        ref={mainScrollRef}
        className={`flex-1 overflow-y-auto overscroll-contain p-3 md:p-5 bg-white/50 transition-opacity duration-200 ${contentVisible ? "opacity-100" : "opacity-0"}`}
      >
        <div
          className={`${currentScreen.layout === "problem" ? "max-w-6xl" : "max-w-4xl"} mx-auto space-y-8 pb-20 transition-[padding-bottom] duration-200`}
          style={mathKeyboardOpen ? { paddingBottom: "380px" } : undefined}
        >
          {(() => {
          const isContext = (b: (typeof currentScreen.blocks)[number]) => b.type === "text" || b.type === "image";
          const questionBlocks = currentScreen.blocks.filter((b) => !isContext(b));
          const hasAnswer = (b: (typeof currentScreen.blocks)[number]) => {
            const a = answers[b.id];
            if (Array.isArray(a)) return a.some((v) => v !== "" && v !== null && v !== undefined);
            return a !== undefined && a !== null && String(a).trim() !== "";
          };
          const renderBlock = (block: (typeof currentScreen.blocks)[number]) => {
            // Questions débloquées une par une : tant que la précédente n'a pas reçu de réponse, celle-ci reste fermée.
            const questionIndex = questionBlocks.indexOf(block);
            const previousQuestion = questionIndex > 0 ? questionBlocks[questionIndex - 1] : undefined;
            const locked =
              currentScreen.sequential &&
              !reviewMode &&
              previousQuestion !== undefined &&
              !(submittedBlocks.has(previousQuestion.id) || hasAnswer(previousQuestion) || inlineText[previousQuestion.id]?.status === "correct" || inlineText[previousQuestion.id]?.status === "revealed");
            if (locked) {
              return (
                <div key={block.id} className="rounded-2xl border border-dashed border-[var(--greek-gold)] bg-[var(--greek-cream)]/30 px-5 py-4 flex items-center gap-3 text-sm text-gray-500">
                  <Lock className="w-4 h-4 text-[var(--greek-gold)] shrink-0" />
                  <span>
                    <span className="font-semibold text-[var(--greek-blue)]"><MathText text={block.title || "Question suivante"} /></span> : réponds d&apos;abord à la question précédente.
                  </span>
                </div>
              );
            }
            const isSubmitted = reviewMode || submittedBlocks.has(block.id);
            const answer = answers[block.id];
            const inline = inlineText[block.id];
            const inlineResolved = inline?.status === "correct" || inline?.status === "revealed";

            // Determine correctness for feedback
            const isCorrect = isSubmitted ? results[block.id] ?? false : false;
            const ungraded = !!revealed[block.id]?.ungraded;
            const shownCorrect = ungraded ? undefined : isCorrect;

            return (
              <div
                key={block.id}
                className="bg-[var(--greek-cream)]/30 rounded-2xl overflow-hidden p-4 md:p-6 border border-[var(--greek-gold)]"
              >
                <div className="flex justify-between items-start mb-4">
                  <h4 className="font-bold text-lg text-[var(--greek-blue)] font-[family-name:var(--font-display)]">
                    <MathText text={block.title} />
                  </h4>
                  <div className="flex items-center gap-2 shrink-0">
                    {block.type !== "image" && (block.content || block.title) && (
                      <ReadAloudButton
                        text={`${block.content || block.title || ""}${block.options?.length && block.type !== "fill_in_the_blank" ? `. ${block.options.map((o, i) => `Choix ${i + 1} : ${o}`).join(". ")}` : ""}`}
                      />
                    )}
                    {!!block.points && (
                      <span className="text-xs font-bold bg-[var(--greek-gold)]/20 text-[var(--greek-bronze)] border border-[rgba(197,161,72,0.25)] px-2 py-1 rounded-full">
                        {plural(block.points, "pt")}
                      </span>
                    )}
                  </div>
                </div>

                {block.content && block.type === "image" && (
                  <div className="mb-6">
                    {block.mediaType === "video" ? (
                      <video src={block.content} controls className="max-h-96 rounded-lg border bg-black" />
                    ) : block.mediaType === "audio" ? (
                      <audio src={block.content} controls className="w-full max-w-md" />
                    ) : (
                      <img src={block.content} alt={plainMath(block.title)} className="max-h-96 object-contain rounded-lg border bg-gray-50" />
                    )}
                  </div>
                )}

                {block.content && block.type !== "fill_in_the_blank" && block.type !== "image" && (
                  <div
                    className="prose max-w-none mb-6 text-gray-600 prose-headings:text-[var(--greek-blue)] prose-a:text-[var(--greek-blue)]"
                    dangerouslySetInnerHTML={{ __html: renderLatexInHTML(renderMathGraphPlaceholders(block.content || "")) }}
                  />
                )}

                {block.hints && block.hints.length > 0 && !isSubmitted && (
                  <div className="mb-4 space-y-2">
                    {block.hints.slice(0, hintsShown[block.id] ?? 0).map((hint, i) => (
                      <div key={i} className="flex items-start gap-2 rounded-lg border border-[rgba(197,161,72,0.4)] bg-[var(--greek-cream)] px-3 py-2 text-sm text-[var(--greek-bronze)]">
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-[var(--greek-gold)]" />
                        <div dangerouslySetInnerHTML={{ __html: renderLatexInHTML(hint) }} />
                      </div>
                    ))}
                    {(hintsShown[block.id] ?? 0) < block.hints.length && (
                      <GlassButton
                        onClick={() => setHintsShown((prev) => ({ ...prev, [block.id]: (prev[block.id] ?? 0) + 1 }))}
                        variant="outline"
                        size="sm"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        {(hintsShown[block.id] ?? 0) === 0 ? "Un coup de pouce ?" : "Encore un coup de pouce"} ({hintsShown[block.id] ?? 0}/{block.hints.length})
                      </GlassButton>
                    )}
                  </div>
                )}

                {/* Interactive Elements */}
                <div className="mt-4" key={String(restored)}>
                  {block.type === "text_input" && <TextInputAnswer blockModes={blockModes} block={block} setBlockModes={setBlockModes} isSubmitted={isSubmitted} inlineResolved={inlineResolved} answer={answer} handleBlockAnswerChange={handleBlockAnswerChange} answers={answers} mathfieldRefs={mathfieldRefs} isCorrect={shownCorrect} inline={inline} exercise={exercise} verifyTextBlock={verifyTextBlock} />}

                  {(block.type === "single_choice" ||
                    block.type === "true_false") && (
                    <div className="space-y-2">
                      {(block.options?.length ? block.options : block.type === "true_false" ? ["Vrai", "Faux"] : []).map((option, idx) => {
                        const isSelected = answer === option;
                        let tone: GlassTone = "idle";

                        if (isSubmitted) {
                          if (option === revealed[block.id]?.correctAnswer)
                            tone = "right";
                          else if (isSelected)
                            tone = "wrong";
                          else tone = "dim";
                        } else if (isSelected) {
                          tone = "on";
                        }

                        return (
                          <GlassChoice
                            key={idx}
                            disabled={isSubmitted}
                            onClick={() =>
                              handleBlockAnswerChange(block.id, option)
                            } tone={tone} shape="row" aria-pressed={isSelected} className="w-full px-4 py-3 font-medium">
                            <span
                              dangerouslySetInnerHTML={{
                                __html: renderLatexInHTML(option),
                              }}
                            />
                          </GlassChoice>
                        );
                      })}
                    </div>
                  )}

                  {(block.type === "multiple_choice" || block.type === "qcm") && (
                    <div className="space-y-2">
                      {block.type === "multiple_choice" && (
                        <p className="text-sm font-semibold text-[var(--greek-bronze)]">{MULTIPLE_HINT}</p>
                      )}
                      {block.options?.map((option, idx) => {
                        const currentSelected = Array.isArray(answer)
                          ? answer
                          : [];
                        const isSelected = currentSelected.includes(option);

                        let tone: GlassTone = "idle";
                        if (isSubmitted) {
                          const revealedAnswer = revealed[block.id]?.correctAnswer;
                          const correctArr = Array.isArray(revealedAnswer)
                            ? revealedAnswer
                            : revealedAnswer !== undefined
                            ? [revealedAnswer]
                            : [];
                          if (correctArr.includes(option))
                            tone = "right";
                          else if (isSelected)
                            tone = "wrong";
                          else tone = "dim";
                        } else if (isSelected) {
                          tone = "on";
                        }

                        return (
                          <GlassChoice
                            key={idx}
                            disabled={isSubmitted}
                            onClick={() => {
                              if (isSubmitted) return;
                              const newSelected = isSelected
                                ? currentSelected.filter(
                                    (a) => a !== option
                                  )
                                : [...currentSelected, option];
                              handleBlockAnswerChange(block.id, newSelected);
                            }} tone={tone} shape="row" aria-pressed={isSelected} className="w-full px-4 py-3 font-medium">
                            <span
                              dangerouslySetInnerHTML={{
                                __html: renderLatexInHTML(option),
                              }}
                            />
                          </GlassChoice>
                        );
                      })}
                    </div>
                  )}

                  {block.type === "fill_in_the_blank" && block.figureSpec && (
                    <div className="text-gray-800">
                      {block.content && (
                        <div className="prose max-w-none mb-2" dangerouslySetInnerHTML={{ __html: renderLatexInHTML(block.content) }} />
                      )}
                      <FigureInputs
                        spec={block.figureSpec}
                        values={answerList(answer) as string[]}
                        disabled={!!isSubmitted}
                        expected={revealed[block.id]?.blanks}
                        submitted={!!isSubmitted}
                        onChange={(next) => handleBlockAnswerChange(block.id, next)}
                      />
                    </div>
                  )}

                  {block.type === "fill_in_the_blank" && !block.figureSpec && (
                    <div className="text-lg leading-loose text-gray-800">
                      {/* Chaque trou est un champ posé à sa place : dans la phrase, dans une case de tableau ou DANS la figure. */}
                      <SlotHtml
                        html={renderLatexInHTML(tokenizeSlots(block.content || ""))}
                        values={answerList(answer) as string[]}
                        disabled={!!isSubmitted}
                        expected={revealed[block.id]?.blanks}
                        submitted={!!isSubmitted}
                        onChange={(next) => handleBlockAnswerChange(block.id, next)}
                      />
                    </div>
                  )}

                  {block.type === "matching" && (
                    <MatchingDragList
                      lefts={(block.pairs || []).map((p) => p.left)}
                      shuffledRights={shuffledRightOptions[block.id] || []}
                      savedAnswer={Array.isArray(answer) && answer.length ? (answer as string[]) : undefined}
                      disabled={!!isSubmitted}
                      onChange={(next) => handleBlockAnswerChange(block.id, next)}
                      getItemClass={(right, i) => {
                        if (!isSubmitted) return "border-gray-200 bg-white";
                        const correctRight = revealed[block.id]?.pairs?.[i]?.right;
                        return right === correctRight ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50";
                      }}
                    />
                  )}

                  {block.type === "ordering" && (
                    <OrderingDragList
                      shuffledItems={shuffledOrderingItems[block.id] || block.items || []}
                      savedAnswer={Array.isArray(answer) && answer.length ? (answer as string[]) : undefined}
                      disabled={!!isSubmitted}
                      onChange={(next) => handleBlockAnswerChange(block.id, next)}
                      getItemClass={(item, i) => {
                        if (!isSubmitted) return "border-gray-200 bg-white";
                        const correctItem = revealed[block.id]?.items?.[i];
                        return item === correctItem ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50";
                      }}
                    />
                  )}

                  {block.type === "categorize" && (
                    <CategorizeDragList
                      displayItems={shuffledCategorizeItems[block.id] || (block.categoryItems || []).map((it, i) => ({ originalIndex: i, text: it.text }))}
                      categories={block.categories || []}
                      savedAnswer={Array.isArray(answer) && answer.length ? (answer as string[]) : undefined}
                      disabled={!!isSubmitted}
                      onChange={(next) => handleBlockAnswerChange(block.id, next)}
                      getItemClass={(originalIndex) => {
                        if (!isSubmitted) return "border-gray-200 bg-white";
                        const correctCategory = revealed[block.id]?.categoryItems?.[originalIndex]?.category;
                        const given = Array.isArray(answer) ? answer[originalIndex] : undefined;
                        return given === correctCategory ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50";
                      }}
                    />
                  )}

                  {block.type === "number_line_point" && (
                    <NumberLinePoint
                      min={block.numberLineMin ?? 0}
                      max={block.numberLineMax ?? 10}
                      step={block.numberLineStep || 1}
                      disabled={!!isSubmitted}
                      savedValue={typeof answer === "number" ? answer : undefined}
                      onChange={(v) => handleBlockAnswerChange(block.id, v)}
                      correctness={
                        isSubmitted
                          ? {
                              correct: !!results[block.id],
                              correctValue: parseFloat(String(revealed[block.id]?.correctAnswer ?? answer)),
                            }
                          : null
                      }
                    />
                  )}

                  {block.type === "click_error" && <ClickErrorAnswer block={block} answer={answer} isSubmitted={isSubmitted} revealed={revealed} handleBlockAnswerChange={handleBlockAnswerChange} />}

                  {block.type === "coding" && <CodingAnswer isSubmitted={isSubmitted} answer={answer} handleBlockAnswerChange={handleBlockAnswerChange} block={block} isCorrect={shownCorrect} exercise={exercise} />}

                  {block.type === "impossible_search" && <ImpossibleSearchAnswer isSubmitted={isSubmitted} answer={answer} handleBlockAnswerChange={handleBlockAnswerChange} block={block} isCorrect={shownCorrect} exercise={exercise} />}
                </div>

                {/* Feedback after global validation */}
                {isSubmitted && (
                  <div className="mt-4 pt-4 border-t border-[rgba(197,161,72,0.25)] flex flex-col gap-3">
                    <AnswerFeedback
                      kind={ungraded ? "unavailable" : isCorrect ? "correct" : "wrong"}
                      feedback={aiFeedback[block.id]}
                      points={isCorrect ? block.points : undefined}
                      correctAnswer={!isCorrect && typeof revealed[block.id]?.correctAnswer === "string" && ["text_input", "impossible_search"].includes(block.type) ? (revealed[block.id].correctAnswer as string) : undefined}
                    />

                    {adminEditedAnswers[block.id] !== undefined && (
                      <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg text-purple-800 text-xs">
                        <span className="font-bold block mb-0.5">Réponse corrigée par l&apos;admin :</span>
                        {typeof adminEditedAnswers[block.id] === "string" ? adminEditedAnswers[block.id] : JSON.stringify(adminEditedAnswers[block.id])}
                      </div>
                    )}
                    {adminComments[block.id] && (
                      <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg text-purple-800 text-xs">
                        <span className="font-bold block mb-0.5">Commentaire de l&apos;admin :</span>
                        {adminComments[block.id]}
                      </div>
                    )}
                    {adminMode && <AdminReviewPanel block={block} answer={answer} adminComments={adminComments} adminEditedAnswers={adminEditedAnswers} adminMode={adminMode} />}
                  </div>
                )}
              </div>
            );
          };
          if (currentScreen.layout !== "problem") return currentScreen.blocks.map(renderBlock);
          // Problème guidé : l'énoncé commun (texte, figure) reste visible à côté des questions.
          const contextBlocks = currentScreen.blocks.filter((b, i) => isContext(b) && currentScreen.blocks.slice(0, i).every(isContext));
          const stepBlocks = currentScreen.blocks.filter((b) => !contextBlocks.includes(b));
          return (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start">
              <div className="space-y-6 lg:sticky lg:top-2">{contextBlocks.map(renderBlock)}</div>
              <div className="space-y-6">{stepBlocks.map(renderBlock)}</div>
            </div>
          );
          })()}
        </div>
      </div>

      {gradingError && (
        <div
          className="mx-4 mb-24 md:mb-3 p-3 rounded-xl flex items-start gap-2 shrink-0"
          style={{ background: "#fffbeb", color: "#92400e" }}
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm">{gradingError} Tes réponses sont conservées, tu peux revalider.</p>
        </div>
      )}

      {/* Footer Navigation */}
      <div ref={caliaFloorRef} className={`bg-[var(--greek-cream)] border-t border-[var(--greek-gold)] p-3 md:p-4 flex justify-between absolute inset-x-0 bottom-0 z-10 md:static md:shrink-0 transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] will-change-transform motion-reduce:transition-none ${footerHidden ? "translate-y-full md:translate-y-0" : ""}`}>
        <GlassButton
          onClick={handlePrevPage}
          disabled={currentScreenIndex === 0}
          variant="ghost"
          style={currentScreenIndex === 0 ? { opacity: 0 } : undefined}
        >
          <ArrowLeft className="w-4 h-4" /> Précédent
        </GlassButton>

        {reviewMode ? (
          <GlassButton
            onClick={handleNextPage}
            disabled={currentScreenIndex >= screens.length - 1}
            variant="navy"
          >
            Suivant <ArrowRight className="w-4 h-4" />
          </GlassButton>
        ) : (
        <GlassButton
          onClick={
            showReview
              ? currentScreenIndex < screens.length - 1
                ? handleNextPage
                : openCorrection
                ? onBack || (() => {})
                : () => {
                    // La copie est déjà enregistrée à la validation : revenir à l'écran de fin, sans nouvel essai.
                    setShowReview(false);
                    setExerciseCompleted(true);
                  }
              : currentScreenIndex < screens.length - 1
              ? handleNextPage
              : validateAllAnswers
          }
          disabled={isValidating}
          variant="navy"
        >
          {isValidating ? (
            <>
              <LoaderDots /> Validation...
            </>
          ) : showReview ? (
            currentScreenIndex < screens.length - 1 ? (
              <>
                Suivant <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                {openCorrection ? "Fermer" : "Terminer l'exercice"} <CheckMark className="w-4 h-4" />
              </>
            )
          ) : currentScreenIndex < screens.length - 1 ? (
            <>
              Suivant <ArrowRight className="w-4 h-4" />
            </>
          ) : (
            <>
              <span className="hidden md:inline">Valider et terminer</span><span className="md:hidden">Terminer</span> <CheckMark className="w-4 h-4" />
            </>
          )}
        </GlassButton>
        )}
      </div>
    </div>
  );
}
