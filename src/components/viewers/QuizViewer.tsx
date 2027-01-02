"use client";

import CrossMark from "@/components/ui/CrossMark";
import { gradedTotal, ungradedCount, ungradedNote } from "@/lib/ungraded";
import GlassChoice, { type GlassTone } from "@/components/ui/GlassChoice";
import CheckMark from "@/components/ui/CheckMark";
import MathText from "@/components/MathText";
import Emblem3D from "@/components/Emblem3D";
import AnswerFeedback from "@/components/viewers/AnswerFeedback";
import LoaderDots from "@/components/LoaderDots";
import ViewerCloseButton from "@/components/viewers/ViewerCloseButton";
import { useState, useEffect, useRef } from "react";
import { ArrowRight, ArrowLeft, Type, HelpCircle, Clock, AlertTriangle, RotateCcw } from "lucide-react";
import CodeEditor from "@/components/viewers/CodeEditor";
import { isCodeQuestion } from "@/lib/codeEditing";
import { MULTIPLE_HINT } from "@/lib/multipleChoice";
import type { Question } from "@/components/admin/QuizBuilder";
import { supabase } from "@/lib/supabaseClient";
import { renderLatexInHTML } from "@/lib/katexLoader";
import { renderMathGraphPlaceholders, enhanceMathGraphs, useMathGraphReady } from "@/lib/lazyMathGraph";
import GlassButton from "@/components/ui/GlassButton";
import { useCaliaFloor } from "@/lib/caliaFloor";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { AdminAttemptControls } from "@/components/viewers/blocks/AdminAttemptControls";
import { passThreshold } from "@/lib/scorePercent";
import { attemptNotice, isRecovered } from "@/lib/attemptNote";
import { attemptOrder } from "@/lib/seededShuffle";
import type { SavedAttempt } from "@/types/attempts";
import { fetchMiniComment } from "@/lib/miniComment";
import RecoveryCard from "@/components/child/content/RecoveryCard";
import ResultScreen from "@/components/viewers/blocks/ResultScreen";
import { settledVerdicts, useInlineVerify } from "@/components/viewers/useInlineVerify";
import { postJson, useLeaveSave } from "@/components/viewers/useLeaveSave";
import { useStudyTime } from "@/components/viewers/useStudyTime";
import ReadAloudButton from "@/components/ReadAloudButton";




/** Réponse d'un élève à une question : un choix (ou « true »/« false »), une saisie, ou plusieurs choix. */
type QuizAnswer = string | string[];

/** Réponse de /api/child/quizzes/[id]/grade pour une question. */
interface QuizGradeResponse {
  unavailable?: boolean;
  /** Quota de corrections épuisé : fausse faute de correction, mais au barème. */
  quota?: boolean;
  error?: string;
  is_correct?: boolean;
  feedback?: string;
  comment_token?: string;
  reveal?: { correctAnswer?: string | string[]; explanation?: string };
}

export interface QuizViewerProps {
  quiz: {
    id?: string | number;
    title: string;
    description?: string | null;
    content_json: Question[] | null;
    time_limit_minutes?: number | null;
    level?: string;
    min_score_percent?: number | null;
    course_id?: string | number | null;
  };
  onComplete?: (score: number, totalPoints: number, timeSpent: number, saved?: SavedAttempt) => void;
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
  /** Ouvre directement la correction de la dernière tentative au lieu de l'écran de fin */
  openCorrection?: boolean;
  initialProgress?: {
    answers?: Record<number, QuizAnswer>;
    questionResults?: Record<number, boolean>;
    questionFeedbacks?: Record<number, string>;
    revealed?: Record<number, { correctAnswer?: string | string[]; explanation?: string }>;
    score?: number;
    adminComments?: Record<string, string>;
    adminEditedAnswers?: Record<string, QuizAnswer>;
  } | null;
  /** Voir ExerciseViewer.tsx — même contrat, réutilisé tel quel côté quiz. */
  adminMode?: {
    onComment: (key: string, text: string) => void;
    onEditAnswer: (key: string, value: QuizAnswer) => void;
    saving?: boolean;
  };
}

export default function QuizViewer({ quiz, onComplete, onBack, embedded = false, reviewMode, forceNewAttempt, bestScorePercent, openCorrection, initialProgress, adminMode, attemptNumber = 0, recovery }: QuizViewerProps) {
  // Calia se pose au-dessus de la barre « Précédent / Suivant » au lieu de la recouvrir.
  const caliaFloorRef = useCaliaFloor();
  const questions = quiz.content_json || [];
  const [order] = useState(attemptNumber);
  const [saved, setSaved] = useState<SavedAttempt>({ recovery });
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, QuizAnswer>>(
    () => (reviewMode ? initialProgress?.answers : undefined) || {}
  );
  const [adminComments] = useState<Record<string, string>>(() => initialProgress?.adminComments || {});
  const [adminEditedAnswers] = useState<Record<string, QuizAnswer>>(() => initialProgress?.adminEditedAnswers || {});
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(!!reviewMode);
  const [score, setScore] = useState(() => (reviewMode ? initialProgress?.score : 0) || 0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [showReview, setShowReview] = useState(!!reviewMode);
  const [showExplanation, setShowExplanation] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [gradingError, setGradingError] = useState<string | null>(null);

  // Correction immédiate des questions "text_input" (même style que les
  // mini-exercices de cours) : vérifier tout de suite, réessayer, et
  // proposer la réponse après 2 échecs plutôt que de laisser retenter à
  // l'infini. Une fois résolu, la validation finale réutilise ce verdict
  // au lieu de rappeler l'IA.
  const { inlineText, setInlineText, verify } = useInlineVerify<number>();

  const verifyTextQuestion = (idx: number) => {
    const q = questions[idx];
    return verify(idx, answers[idx], () => {
      const quizId = quiz.id || "preview";
      return fetch(quizId === "demo" ? "/api/demo/grade" : `/api/child/quizzes/${quizId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(quizId === "demo" ? { kind: "quiz" } : {}),
          question_id: q.id,
          answer: answers[idx],
          retry: true,
          level: quiz.level || "6eme",
          question: q.text,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          points: q.points,
        }),
      });
    });
  };
  const [questionResults, setQuestionResults] = useState<
    Record<number, boolean>
  >(() => (reviewMode ? initialProgress?.questionResults : undefined) || {});
  const [questionFeedbacks, setQuestionFeedbacks] = useState<
    Record<number, string>
  >(() => (reviewMode ? initialProgress?.questionFeedbacks : undefined) || {});
  // Réponse correcte / explication, révélées par le serveur uniquement après
  // soumission de chaque question (jamais présentes dans le contenu initial).
  const [revealed, setRevealed] = useState<
    Record<number, { correctAnswer?: string | string[]; explanation?: string; ungraded?: boolean }>
  >(() => (reviewMode ? initialProgress?.revealed : undefined) || {});
  const notedTotal = (rev: typeof revealed) => gradedTotal(questions.map((q, i) => ({ key: i, points: q.points || 1 })), rev);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  useStudyTime("quiz", quiz.id);

  // Timer
  const timeLimitSeconds = quiz.time_limit_minutes ? quiz.time_limit_minutes * 60 : null;
  const [elapsed, setElapsed] = useState(0); // seconds elapsed
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const timeUpRef = useRef<() => void>(() => {});
  useEffect(() => { timeUpRef.current = validateAllAnswers; });
  // Le chrono démarre au montage ; cet effet précède celui du minuteur, qui lit startTimeRef.
  useEffect(() => { startTimeRef.current = Date.now(); }, []);

  useEffect(() => {
    if (reviewMode || quizCompleted || showReview) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsed(secs);
      // Auto-submit when countdown hits 0
      if (timeLimitSeconds && secs >= timeLimitSeconds) {
        if (timerRef.current) clearInterval(timerRef.current);
        timeUpRef.current();
      }
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- dépendances volontairement limitées : l'effet ne doit se relancer que sur son déclencheur
  }, [quizCompleted, showReview]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };
  const displayTime = timeLimitSeconds
    ? Math.max(0, timeLimitSeconds - elapsed)
    : elapsed;
  const isLowTime = timeLimitSeconds ? displayTime <= 30 : false;

  const currentQuestion = questions[currentQuestionIndex];
  const options = attemptOrder(currentQuestion?.options ?? [], `${quiz.id}-${currentQuestion?.id}`, order);

  // Dynamic progress tracking
  const saveProgress = async (status: 'in_progress' | 'completed', currentScore: number, scorePercent?: number, passed?: boolean, gradedPoints?: number, detail?: Record<string, unknown>): Promise<SavedAttempt | undefined> => {
    const isPreview = quiz.id === undefined || quiz.id === "preview" || quiz.id === "demo";
    if (isPreview) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    const totalPoints = gradedPoints ?? notedTotal(revealed);
    const timeSpent = status === 'completed' ? elapsed : 0;

    try {
      const res = await fetch("/api/child/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "quiz",
          userId: session.user.id,
          itemId: quiz.id,
          score: currentScore,
          totalPoints,
          timeSpent,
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

  const userIdRef = useRef<string | null>(null);
  // Sauvegarde la progression détaillée (réponses, résultats, feedback) en base
  const saveDetailedProgress = async (status: 'in_progress' | 'completed', extra?: { results?: Record<number, boolean>; feedbacks?: Record<number, string>; revealed?: Record<number, { correctAnswer?: string | string[]; explanation?: string }>; finalScore?: number }) => {
    const isPreview = quiz.id === undefined || quiz.id === "preview" || quiz.id === "demo";
    if (isPreview || reviewMode) return;
    // Identifiant gardé : au rechargement, l'envoi doit partir sans attendre.
    userIdRef.current ??= (await supabase.auth.getSession()).data.session?.user.id ?? null;
    if (!userIdRef.current) return;
    try {
      await postJson(`/api/child/quizzes/${quiz.id}/progress`, {
          userId: userIdRef.current,
          progress: {
            answers,
            currentQuestionIndex,
            questionResults: extra?.results ?? questionResults,
            questionFeedbacks: extra?.feedbacks ?? questionFeedbacks,
            revealed: extra?.revealed ?? revealed,
            score: extra?.finalScore ?? score,
            status,
            inlineText: settledVerdicts(inlineText),
            timeSpent: Math.floor((Date.now() - startTimeRef.current) / 1000),
          },
      });
    } catch (e) {
      console.error("Failed to save quiz progress", e);
    }
  };

  // Charge la progression en cours depuis la base (reprise après déconnexion)
  useEffect(() => {
    if (reviewMode) return;
    const isPreview = quiz.id === undefined || quiz.id === "preview" || quiz.id === "demo";
    if (isPreview) return;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;
      userIdRef.current = session.user.id;
      try {
        const res = await fetch(`/api/child/quizzes/${quiz.id}/progress?userId=${session.user.id}`);
        const data = await res.json();
        // Essai commencé ou continué (jamais en revoyant un quiz terminé, ce qui effacerait sa note).
        // Attendu : la copie d'un essai terminé ne se réécrit qu'une fois la ligne repassée « en cours ».
        if (forceNewAttempt || data?.status !== "completed") await saveProgress('in_progress', 0);
        if (forceNewAttempt) {
          // Nouvel essai : les réponses enregistrées du précédent sont remplacées par une page vierge.
          saveDetailedProgress('in_progress');
        } else if (data?.status === "completed") {
          const p = data?.progress;
          setSaved((s) => ({ ...s, notice: attemptNotice(data.attemptsHistory ?? []), recovered: isRecovered(data.attemptsHistory ?? []) }));
          if (p?.answers) setAnswers(p.answers);
          if (p?.questionResults) setQuestionResults(p.questionResults);
          if (p?.questionFeedbacks) setQuestionFeedbacks(p.questionFeedbacks);
          if (p?.revealed) setRevealed(p.revealed);
          setScore(p?.score || 0);
          setElapsed(p?.timeSpent || 0);
          setIsAnswerSubmitted(true);
          if (openCorrection) {
            setQuizCompleted(false);
            setShowReview(true);
            setCurrentQuestionIndex(0);
          } else {
            setQuizCompleted(true);
            setShowReview(true);
          }
        } else if (data?.status === "in_progress" && data?.progress?.answers) {
          setAnswers(data.progress.answers);
          setInlineText(data.progress.inlineText || {});
          if (typeof data.progress.timeSpent === "number") startTimeRef.current = Date.now() - data.progress.timeSpent * 1000;
          const at = data.progress.currentQuestionIndex;
          if (typeof at === "number") setCurrentQuestionIndex(Math.min(at, Math.max(0, questions.length - 1)));
        }
      } catch (e) {
        console.error("Failed to load quiz progress", e);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const inProgress = !reviewMode && !quizCompleted && !showReview && Object.keys(answers).length > 0;
  useLeaveSave(() => { if (inProgress) saveDetailedProgress('in_progress'); }, () => {});

  // Sauvegarde la progression à chaque réponse (debounced)
  const saveQuizProgressTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!inProgress) return;
    if (saveQuizProgressTimeoutRef.current) clearTimeout(saveQuizProgressTimeoutRef.current);
    saveQuizProgressTimeoutRef.current = setTimeout(() => {
      saveDetailedProgress('in_progress');
    }, 1000);
    return () => {
      if (saveQuizProgressTimeoutRef.current) clearTimeout(saveQuizProgressTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, currentQuestionIndex, inlineText]);



  // Visibility control to prevent flicker
  const [contentVisible, setContentVisible] = useState(false);
  useEffect(() => {
    setContentVisible(false);
    const timer = setTimeout(() => setContentVisible(true), 150);
    return () => clearTimeout(timer);
  }, [currentQuestionIndex]);

  // Scroll back to top when changing question
  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
    // Lecteur intégré dans une page (démo de la page Offres) : on ne fait défiler que le lecteur, jamais la page.
    if (String(quiz.id) !== "demo") window.scrollTo({ top: 0, behavior: "auto" });
  }, [currentQuestionIndex, quiz.id]);

  const graphReady = useMathGraphReady();
  // Rend les graphiques interactifs après affichage
  useEffect(() => {
    const t = setTimeout(() => enhanceMathGraphs(document.body), 200);
    return () => clearTimeout(t);
  }, [currentQuestionIndex, graphReady]);

  const handleSelectOption = (option: string) => {
    if (isAnswerSubmitted) return;

    if (currentQuestion.type === "multiple_choice") {
      const currentSelected = Array.isArray(answers[currentQuestionIndex])
        ? (answers[currentQuestionIndex] as string[])
        : [];
      if (currentSelected.includes(option)) {
        setAnswers({
          ...answers,
          [currentQuestionIndex]: currentSelected.filter((a) => a !== option)
        });
      } else {
        setAnswers({
          ...answers,
          [currentQuestionIndex]: [...currentSelected, option]
        });
      }
    } else {
      setAnswers({
        ...answers,
        [currentQuestionIndex]: option
      });
    }
  };

  async function validateAllAnswers() {
    setIsValidating(true);
    setGradingError(null);
    let totalScore = 0;
    const newResults: Record<number, boolean> = {};
    const newFeedbacks: Record<number, string> = {};
    const newCommentTokens: Record<number, string> = {};
    const newRevealed: Record<number, { correctAnswer?: string | string[]; explanation?: string; ungraded?: boolean }> = {};
    const quizId = quiz.id || "preview";

    // Les questions à corriger partent toutes en même temps (avant : l'une
    // après l'autre, chaque réponse attendait la précédente).
    const pending: number[] = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const answer = answers[i];
      if (!answer) {
        newResults[i] = false;
        continue;
      }
      // Déjà vérifié en direct via le bouton "Vérifier" de la question : on
      // réutilise ce verdict plutôt que de rappeler l'IA une seconde fois.
      const inlineResult = inlineText[i];
      if ((q.type === "text_input" || q.type === "impossible_search") && inlineResult?.resolvedCorrect !== undefined) {
        newResults[i] = inlineResult.resolvedCorrect;
        if (inlineResult.feedback) newFeedbacks[i] = inlineResult.feedback;
        if (inlineResult.revealedAnswer) newRevealed[i] = { correctAnswer: inlineResult.revealedAnswer };
        if (inlineResult.resolvedCorrect) totalScore += inlineResult.resolvedScore ?? q.points;
        continue;
      }
      pending.push(i);
    }

    // La correction se fait toujours côté serveur : le client ne connaît
    // jamais la réponse correcte avant d'avoir soumis la sienne.
    let graded: QuizGradeResponse[];
    try {
      graded = await Promise.all(
        pending.map((i) => {
          const q = questions[i];
          return fetch(quizId === "demo" ? "/api/demo/grade" : `/api/child/quizzes/${quizId}/grade`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...(quizId === "demo" ? { kind: "quiz" } : {}),
              question_id: q.id,
              answer: answers[i],
              level: quiz.level || "6eme",
              // Uniquement utilisé en mode "preview" (aperçu admin) — ignoré
              // par le serveur pour un vrai quiz.
              question: q.text,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              points: q.points,
            }),
          }).then(async (r) => {
            const d: QuizGradeResponse = await r.json().catch(() => ({}));
            if (!r.ok && !d.unavailable) throw new Error(r.status === 401 ? "Ta connexion a expiré : recharge la page pour envoyer tes réponses (elles restent affichées)." : r.status >= 500 || !d.error ? "Correction indisponible, réessaie." : d.error);
            return d;
          });
        }),
      );
    } catch (e) {
      console.error("Failed to grade quiz", e);
      setIsValidating(false);
      setGradingError((e as Error).message || "Correction indisponible, réessaie.");
      return;
    }
    pending.forEach((i, k) => {
      const data = graded[k] || {};
      const isCorrect = !!data.is_correct;
      if (data.unavailable && !data.quota) newRevealed[i] = { ungraded: true };
      if (data.feedback) newFeedbacks[i] = data.feedback;
      if (data.comment_token) newCommentTokens[i] = data.comment_token;
      if (data.reveal) newRevealed[i] = data.reveal;
      newResults[i] = isCorrect;
      if (isCorrect) totalScore += questions[i].points;
    });

    setScore(totalScore);
    setQuestionResults(newResults);
    setQuestionFeedbacks(newFeedbacks);
    // Mini commentaires de l'IA sur les erreurs : ils s'ajoutent à la correction dès qu'ils arrivent.
    Object.entries(newCommentTokens).forEach(([index, token]) => {
      void fetchMiniComment(token).then((comment) => {
        if (comment) setQuestionFeedbacks((prev) => ({ ...prev, [Number(index)]: comment }));
      });
    });
    setRevealed(newRevealed);
    setIsAnswerSubmitted(true);
    setIsValidating(false);
    setQuizCompleted(true);

    // Save completed progress with pass/fail
    const tp = notedTotal(newRevealed);
    const pct = tp > 0 ? Math.round((totalScore / tp) * 100) : 0;
    const didPass = pct >= passThreshold(quiz.min_score_percent);
    void saveProgress('completed', totalScore, pct, tp > 0 && didPass, tp, { answers, questionResults: newResults, revealed: newRevealed, questionFeedbacks: newFeedbacks, timeSpent: elapsed }).then((saved) => {
      setSaved(saved ?? {});
      onComplete?.(totalScore, tp, elapsed, saved);
    });
    saveDetailedProgress('completed', { results: newResults, feedbacks: newFeedbacks, revealed: newRevealed, finalScore: totalScore });
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setShowExplanation(false);
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  if (!questions.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-white border border-[var(--greek-gold)] p-8">
        <Emblem3D kind="quiz" size={80} className="mb-4" />
        <p>Ce quiz ne contient aucune question pour le moment.</p>
      </div>
    );
  }

  if (quizCompleted) {
    const totalPoints = notedTotal(revealed);
    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const note = ungradedNote(ungradedCount(revealed));
    const mins = Math.floor(elapsed / 60);
    const threshold = passThreshold(quiz.min_score_percent);
    const passed = totalPoints > 0 && percentage >= threshold;

    return (
      <ResultScreen
        title={quiz.title}
        notice={saved.notice}
        recovered={saved.recovered}
        emblem={passed ? "trophy" : "quiz"}
        badgeGold={passed}
        badge={passed ? <><CheckMark tone="success" className="w-3.5 h-3.5" /> Quiz réussi</> : <><RotateCcw className="w-3.5 h-3.5" /> {percentage >= threshold - 20 ? "Presque !" : "À retenter"}</>}
        heading={passed ? "Félicitations !" : "Bel effort"}
        message={!totalPoints && note ? note : `${passed
          ? "Quiz réussi. Consulte ta correction ou continue sur ta lancée !"
          : `${percentage >= threshold - 20 ? "Il te manque un peu pour le valider." : "Pas encore validé, c'est normal en apprenant."} Regarde la correction : tu vas y arriver !`} ${note}`}
        stats={[
          { value: `${score}/${totalPoints}`, sub: "points obtenus" },
          { value: mins > 0 ? `${mins} min` : "< 1 min", sub: "temps passé" },
          { value: `${percentage}%`, sub: "réussite" },
        ]}
        passed={passed}
        percentage={percentage}
        threshold={threshold}
        bestScorePercent={bestScorePercent}
        showGoal
        actions={<>
          {saved.recovery && <RecoveryCard offer={saved.recovery} kind="quiz" />}
          <GlassButton
            onClick={() => {
              setQuizCompleted(false);
              setShowReview(true);
              setCurrentQuestionIndex(0);
            }}
            variant="navy"
            fullWidth
            className="font-bold text-base"
          >
            Voir la correction
          </GlassButton>
          {quiz.id === "demo" ? (
            <GlassButton href="/auth/inscription" variant="outline" fullWidth className="font-bold text-base">
              Essayer gratuitement
            </GlassButton>
          ) : (
            <>
              <GlassButton href={quiz.course_id ? `/child/exercises?course=${quiz.course_id}` : "/child/exercises"} variant="navy" fullWidth className="font-bold text-base">
                Faire les exercices
              </GlassButton>
              <GlassButton href={quiz.course_id ? `/child/quiz?course=${quiz.course_id}` : "/child/quiz"} variant="outline" fullWidth className="font-bold text-base">
                Retour aux quiz
              </GlassButton>
            </>
          )}
        </>}
      />
    );
  }

  return (
    <div className="flex flex-col h-full bg-white overflow-clip border border-[var(--greek-gold)]" id="quiz-content-container">
      {/* Header with Progress Bar */}
      <div className="bg-[var(--greek-cream)] border-b border-[var(--greek-gold)] shrink-0">
        <div className="px-3 py-2 md:px-6 md:py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && !embedded && (
              <GlassIconButton icon={ArrowLeft} onClick={onBack} color="navy" size="sm" aria-label="Retour" />
            )}
            {!embedded && (
              <h3 className="font-bold font-[family-name:var(--font-display)] text-[var(--greek-blue)] truncate">
                <MathText text={quiz.title} />
              </h3>
            )}
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            {!showReview && (
              <div aria-label={timeLimitSeconds ? "Temps restant" : "Temps écoulé"} className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border ${isLowTime ? "bg-red-50 border-red-400 text-red-600 animate-pulse" : "bg-[var(--greek-blue)]/10 border-[var(--greek-gold)] text-[var(--greek-blue)]"}`}>
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {timeLimitSeconds ? formatTime(displayTime) : formatTime(elapsed)}
              </div>
            )}
            <div className="text-sm font-medium text-[var(--greek-blue)] bg-[var(--greek-blue)]/10 border border-[var(--greek-gold)] px-3 py-1 rounded-full">
              {currentQuestionIndex + 1} / {questions.length}
            </div>
            <ViewerCloseButton />
          </div>
        </div>
        <div className="bg-gray-100 h-1.5 w-full overflow-hidden">
          <div
            className="bg-[var(--greek-blue)] h-full transition-all duration-500 ease-out"
            style={{
              width: `${(currentQuestionIndex / questions.length) * 100}%`,
            }}
          />
        </div>
      </div>

      <div ref={mainScrollRef} className={`flex-1 overflow-y-auto overscroll-contain p-3 md:p-5 bg-white/50 transition-opacity duration-200 ${contentVisible ? "opacity-100" : "opacity-0"}`}>
        <div className="max-w-4xl mx-auto pt-2 pb-44 md:py-4">
        <div className="bg-[var(--greek-cream)]/30 rounded-2xl overflow-hidden p-4 md:p-6 border border-[var(--greek-gold)]">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[var(--greek-cream)] text-[var(--greek-blue)] font-bold text-sm border border-[rgba(197,161,72,0.25)]">
                {currentQuestionIndex + 1}
              </span>
              <span className="text-gray-400 font-medium text-sm">
                / {questions.length} question{questions.length > 1 ? "s" : ""}
              </span>
            </div>
            <div className="px-3 py-1 bg-[var(--greek-cream)] rounded-full text-xs font-bold text-[var(--greek-bronze)] border border-[rgba(197,161,72,0.25)]">
              {currentQuestion.points} point{currentQuestion.points > 1 ? "s" : ""}
            </div>
          </div>

          <div className="mb-4">
            <ReadAloudButton
              text={`${currentQuestion.group_intro && (currentQuestionIndex === 0 || questions[currentQuestionIndex - 1]?.group_id !== currentQuestion.group_id) ? `${currentQuestion.group_intro}. ` : ""}${currentQuestion.text || ""}. ${currentQuestion.type === "multiple_choice" ? `${MULTIPLE_HINT}. ` : ""}${options.map((o, i) => `Choix ${i + 1} : ${o}`).join(". ")}`}
            />
          </div>

          {/* Contexte partagé pour un groupe de "questions liées" (voir plan :
              modèle quiz plat, chaque question reste notée indépendamment : 
              ceci n'est qu'un rappel du contexte commun, pas un chaînage réel) */}
          {currentQuestion.group_intro &&
            (currentQuestionIndex === 0 ||
              questions[currentQuestionIndex - 1]?.group_id !== currentQuestion.group_id) && (
              <div className="mb-6 rounded-xl border border-[rgba(197,161,72,0.3)] bg-[var(--greek-cream)] p-4">
                <span className="text-xs font-bold text-[var(--greek-gold)] block mb-1">
                  Contexte des questions suivantes
                </span>
                <div
                  className="text-sm text-[var(--greek-bronze)] prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: renderLatexInHTML(currentQuestion.group_intro) }}
                />
              </div>
            )}

          {/* Question */}
          <div className="mb-8 prose prose-lg prose-headings:text-[var(--greek-blue)] max-w-none text-gray-900 font-bold">
            <div dangerouslySetInnerHTML={{ __html: renderLatexInHTML(currentQuestion.text || "") }} />
          </div>

          {/* Options or Input */}
          <div className="mb-8">
            {currentQuestion.type === "text_input" || currentQuestion.type === "impossible_search" ? (
              <div className="space-y-4">
                {(() => {
                  const inline = inlineText[currentQuestionIndex];
                  const inlineResolved = inline?.status === "correct" || inline?.status === "revealed";
                  const isImpossible = currentQuestion.type === "impossible_search";
                  return (
                    <>
                      {isImpossible && (
                        <div className="flex items-start gap-2 rounded-lg border border-[rgba(197,161,72,0.4)] bg-[var(--greek-cream)] p-3 text-sm text-[var(--greek-bronze)]">
                          <AlertTriangle className="w-5 h-5 shrink-0 text-[var(--greek-gold)]" />
                          <span>
                            Attention : cette question n&apos;a peut-être pas de solution. Justifie ta
                            réponse plutôt que de deviner un résultat.
                          </span>
                        </div>
                      )}
                      <div className="relative">
                        {!(!isImpossible && isCodeQuestion(currentQuestion.text || "")) && <Type className="absolute left-3 top-3 text-gray-400 w-5 h-5" />}
                        {!isImpossible && isCodeQuestion(currentQuestion.text || "") ? (
                          <CodeEditor
                            disabled={isAnswerSubmitted || inlineResolved}
                            value={(answers[currentQuestionIndex] as string) || ""}
                            onChange={(code) => setAnswers({ ...answers, [currentQuestionIndex]: code })}
                          />
                        ) : isImpossible ? (
                          <textarea
                            value={(answers[currentQuestionIndex] as string) || ""}
                            onChange={(e) =>
                              !isAnswerSubmitted &&
                              !inlineResolved &&
                              setAnswers({ ...answers, [currentQuestionIndex]: e.target.value })
                            }
                            disabled={isAnswerSubmitted || inlineResolved}
                            placeholder="Explique pourquoi ce problème n'a pas de solution..."
                            className={`w-full min-h-[100px] p-3 pl-10 border-2 rounded-xl text-base outline-none transition-colors ${
                              isAnswerSubmitted
                                ? questionResults[currentQuestionIndex]
                                  ? "border-green-500 bg-green-50 text-green-800"
                                  : revealed[currentQuestionIndex]?.ungraded ? "border-amber-500" : "border-red-500 bg-red-50 text-red-800"
                                : inline?.status === "correct"
                                ? "border-green-500 bg-green-50 text-green-800"
                                : inline?.status === "wrong" || inline?.status === "revealed"
                                ? "border-red-500 bg-red-50 text-red-800"
                                : "border-gray-200 focus:border-[var(--greek-blue)]"
                            }`}
                          />
                        ) : (
                          <input
                            type="text"
                            value={(answers[currentQuestionIndex] as string) || ""}
                            onChange={(e) =>
                              !isAnswerSubmitted &&
                              !inlineResolved &&
                              setAnswers({ ...answers, [currentQuestionIndex]: e.target.value })
                            }
                            disabled={isAnswerSubmitted || inlineResolved}
                            placeholder="Ta réponse..."
                            className={`w-full p-3 pl-10 border-2 rounded-xl text-lg outline-none transition-colors ${
                              isAnswerSubmitted
                                ? questionResults[currentQuestionIndex]
                                  ? "border-green-500 bg-green-50 text-green-800"
                                  : revealed[currentQuestionIndex]?.ungraded ? "border-amber-500" : "border-red-500 bg-red-50 text-red-800"
                                : inline?.status === "correct"
                                ? "border-green-500 bg-green-50 text-green-800"
                                : inline?.status === "wrong" || inline?.status === "revealed"
                                ? "border-red-500 bg-red-50 text-red-800"
                                : "border-gray-200 focus:border-[var(--greek-blue)]"
                            }`}
                          />
                        )}
                      </div>
                      {isAnswerSubmitted && (
                        <AnswerFeedback
                          kind={revealed[currentQuestionIndex]?.ungraded ? "unavailable" : questionResults[currentQuestionIndex] ? "correct" : "wrong"}
                          feedback={questionFeedbacks[currentQuestionIndex]}
                          correctAnswer={
                            !questionResults[currentQuestionIndex] && typeof revealed[currentQuestionIndex]?.correctAnswer === "string"
                              ? (revealed[currentQuestionIndex]!.correctAnswer as string)
                              : undefined
                          }
                        />
                      )}

                      {/* Correction immédiate, même style que les mini-exercices de cours */}
                      {!isAnswerSubmitted && (
                        <>
                          {!inlineResolved && (
                            <GlassButton
                              onClick={() => verifyTextQuestion(currentQuestionIndex)}
                              disabled={!answers[currentQuestionIndex] || inline?.status === "grading"}
                              variant="navy"
                              size="sm"
                              className="min-w-[150px]"
                            >
                              {inline?.status === "grading" ? (
                                <>
                                  <LoaderDots />
                                  <span>Correction...</span>
                                </>
                              ) : (
                                "Vérifier"
                              )}
                            </GlassButton>
                          )}

                          {inline && ["correct", "wrong", "revealed", "unavailable"].includes(inline.status) && (
                            <AnswerFeedback
                              kind={inline.status as "correct" | "wrong" | "revealed" | "unavailable"}
                              feedback={inline.feedback}
                              correctAnswer={inline.status === "revealed" ? inline.revealedAnswer : undefined}
                              tryAgain={inline.status === "wrong"}
                            />
                          )}
                        </>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="space-y-3">
                {currentQuestion.type === "multiple_choice" && (
                  <p className="text-sm font-semibold text-[var(--greek-bronze)]">{MULTIPLE_HINT}</p>
                )}
                {options.map((option, index) => {
                  const currentAns = answers[currentQuestionIndex];
                  const isSelected = Array.isArray(currentAns)
                    ? (currentAns as string[]).includes(option)
                    : currentAns === option;

                  let tone: GlassTone = isSelected ? "on" : "idle";
                  let icon = <CheckMark checked={isSelected} className="w-5 h-5" />;
                  // Une bonne case non cochée doit se distinguer des bonnes cases trouvées.
                  let missed = false;

                  if (isAnswerSubmitted) {
                    const revealedAnswer = revealed[currentQuestionIndex]?.correctAnswer;
                    const correct = Array.isArray(revealedAnswer)
                      ? revealedAnswer
                      : revealedAnswer !== undefined
                      ? [revealedAnswer]
                      : [];
                    const isCorrectOption = correct.includes(option);

                    if (isCorrectOption) {
                      tone = "right";
                      icon = <CheckMark tone="success" className="w-5 h-5" />;
                      missed = currentQuestion.type === "multiple_choice" && !isSelected;
                    } else if (isSelected && !isCorrectOption) {
                      tone = "wrong";
                      icon = <CrossMark className="w-5 h-5 text-red-500" />;
                    } else {
                      tone = "dim";
                    }
                  }

                  return (
                    <GlassChoice
                      key={index}
                      onClick={() => handleSelectOption(option)}
                      disabled={isAnswerSubmitted} tone={tone} shape="row" aria-pressed={isSelected} className="w-full p-4 flex items-center gap-4">
                      <div className="flex-shrink-0">{icon}</div>
                      <div className="font-medium text-lg prose prose-sm max-w-none">
                        <div dangerouslySetInnerHTML={{ __html: renderLatexInHTML(option || "") }} />
                      </div>
                      {missed && <span className="ml-auto shrink-0 text-xs font-bold text-[var(--greek-bronze)]">Oubliée</span>}
                    </GlassChoice>
                  );
                })}
                {isAnswerSubmitted && currentQuestion.type === "multiple_choice" && (
                  <AnswerFeedback kind={questionResults[currentQuestionIndex] ? "correct" : "wrong"} />
                )}
              </div>
            )}
          </div>

          {/* Explanation — révélée par le serveur uniquement après soumission */}
          {isAnswerSubmitted && revealed[currentQuestionIndex]?.explanation && (
            <>
              {/* En mode révision : toujours visible. Sinon : bouton toggle */}
              {!showReview && (
                <div className="mb-4">
                  <GlassButton onClick={() => setShowExplanation(v => !v)} variant="outline" size="sm">
                    <HelpCircle className="w-4 h-4" />
                    {showExplanation ? "Masquer l'explication" : "Voir l'explication"}
                  </GlassButton>
                </div>
              )}
              {(showReview || showExplanation) && (
                <div className="mb-8 p-6 bg-[var(--greek-cream)] rounded-xl border border-[rgba(197,161,72,0.25)]">
                  <div className="flex items-center gap-2 text-[var(--greek-blue)] font-bold mb-2">
                    <HelpCircle className="w-5 h-5" />
                    Explication
                  </div>
                  <div className="text-[var(--greek-bronze)] prose prose-sm max-w-none">
                    <div dangerouslySetInnerHTML={{ __html: renderLatexInHTML(renderMathGraphPlaceholders(revealed[currentQuestionIndex]?.explanation || "")) }} />
                  </div>
                </div>
              )}
            </>
          )}

          {isAnswerSubmitted && (
            <div className="mb-6 space-y-2">
              {adminEditedAnswers[String(currentQuestionIndex)] !== undefined && (
                <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg text-purple-800 text-xs">
                  <span className="font-bold block mb-0.5">Réponse corrigée par l&apos;admin :</span>
                  {typeof adminEditedAnswers[String(currentQuestionIndex)] === "string" ? adminEditedAnswers[String(currentQuestionIndex)] : JSON.stringify(adminEditedAnswers[String(currentQuestionIndex)])}
                </div>
              )}
              {adminComments[String(currentQuestionIndex)] && (
                <div className="bg-purple-50 border border-purple-200 p-3 rounded-lg text-purple-800 text-xs">
                  <span className="font-bold block mb-0.5">Commentaire de l&apos;admin :</span>
                  {adminComments[String(currentQuestionIndex)]}
                </div>
              )}
              {adminMode && (
                <AdminAttemptControls
                  itemKey={String(currentQuestionIndex)}
                  currentAnswer={answers[currentQuestionIndex]}
                  existingComment={adminComments[String(currentQuestionIndex)]}
                  existingEditedAnswer={adminEditedAnswers[String(currentQuestionIndex)]}
                  adminMode={adminMode}
                />
              )}
            </div>
          )}
        </div>

          {gradingError && (
            <div
              className="p-3 rounded-xl flex items-start gap-2"
              style={{ background: "#fffbeb", color: "#92400e" }}
            >
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="text-sm">{gradingError} Tes réponses sont conservées, tu peux revalider.</p>
            </div>
          )}

          {/* Actions */}
          <div ref={caliaFloorRef} className="flex justify-between pt-4 border-t border-gray-100">
            <GlassButton
              onClick={handlePrevQuestion}
              disabled={currentQuestionIndex === 0 || !showReview}
              variant="ghost"
              style={currentQuestionIndex === 0 || !showReview ? { opacity: 0 } : undefined}
            >
              <ArrowLeft className="w-5 h-5" /> Précédent
            </GlassButton>
            <GlassButton
              onClick={
                showReview
                  ? currentQuestionIndex < questions.length - 1
                    ? handleNextQuestion
                    : reviewMode || openCorrection
                    ? onBack || (() => {})
                    : () => {
                        setShowReview(false);
                        setQuizCompleted(true);
                      }
                  : currentQuestionIndex < questions.length - 1
                  ? handleNextQuestion
                  : validateAllAnswers
              }
              disabled={
                isValidating ||
                (!showReview &&
                  (currentQuestion.type === "multiple_choice"
                    ? !(answers[currentQuestionIndex]?.length > 0)
                    : !answers[currentQuestionIndex]))
              }
              variant="navy"
              className="group"
            >
              {isValidating ? (
                <>
                  <LoaderDots /> Validation...
                </>
              ) : showReview ? (
                currentQuestionIndex < questions.length - 1 ? (
                  <>
                    Suivant
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                ) : (
                  <>
                    {reviewMode || openCorrection ? "Fermer" : "Terminer la révision"}
                    <CheckMark tone="success" className="w-5 h-5" />
                  </>
                )
              ) : currentQuestionIndex < questions.length - 1 ? (
                <>
                  Suivant
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              ) : (
                <>
                  <span className="hidden md:inline">Valider et terminer</span><span className="md:hidden">Terminer</span>
                  <CheckMark tone="success" className="w-5 h-5" />
                </>
              )}
            </GlassButton>
          </div>
        </div>
      </div>
    </div>
  );
}
