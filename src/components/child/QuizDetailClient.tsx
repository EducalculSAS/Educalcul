"use client";
import { quizThumbnailSrc } from "@/lib/quizThumbnail";

import CheckMark from "@/components/ui/CheckMark";
import MathText from "@/components/MathText";
import Emblem3D from "@/components/Emblem3D";
import StateScreen from "@/components/StateScreen";
import type { AttemptSummary, SavedAttempt } from "@/types/attempts";
import RecoveryCard from "@/components/child/content/RecoveryCard";
import { useKatexIn } from "@/lib/useKatexIn";
import { useState, useEffect, useRef } from "react";
import { Clock, Trophy, BookOpen } from "lucide-react";
import type { QuizViewerProps } from "@/components/viewers/QuizViewer";
import dynamic from "next/dynamic";
import { preloadWhenIdle } from "@/lib/preloadWhenIdle";

// Le lecteur (formules, figures, correction) ne sert qu'après « Commencer » : chargé à part pour que la page d'aperçu
// s'affiche vite sur téléphone, puis préchargé pendant les temps morts pour que le clic reste instantané.
const loadQuizViewer = () => import("@/components/viewers/QuizViewer");
const QuizViewer = dynamic(loadQuizViewer, { ssr: false, loading: () => <AppLoader /> });
import AppLoader from "@/components/AppLoader";
import { difficultyBorderClass } from "@/lib/difficultyLevels";
import { passThreshold } from "@/lib/scorePercent";
import { countedAttempts, parseVariantId } from "@/lib/variants";
import DifficultyBadge from "@/components/DifficultyBadge";
import { FullscreenViewer, useReaderOpen, DetailBackButton, ContentHero, StartAttemptButton, AttemptsCounter, AttemptsHistory } from "@/components/child/content/DetailParts";
import { useAITutor } from "@/contexts/AITutorContext";

/** Page de détail quiz : le contenu (déjà purgé des réponses côté serveur)
 * et l'historique de tentatives arrivent en props quand id !== "preview"
 * (aperçu admin transmis via une ligne content_previews, cf. la page
 * serveur). */
/** Quiz tel que chargé par la page serveur : ce que lit le lecteur, plus quelques champs d'affichage. */
export type QuizDetail = QuizViewerProps["quiz"] & { difficulty_level?: string; estimated_time?: number | null; max_attempts?: number | null; courses?: { title?: string; thumbnail_url?: string | null } | null; thumbnail_filename?: string | null };

export default function QuizDetailClient({
  quizId,
  initialQuiz,
  initialAttemptsHistory,
  initialAlreadyCompleted,
  initialRecovery,
}: {
  quizId: string;
  initialQuiz: QuizDetail | null;
  initialAttemptsHistory: AttemptSummary[];
  initialAlreadyCompleted: boolean;
  initialRecovery?: SavedAttempt["recovery"];
}) {
  useEffect(() => preloadWhenIdle(loadQuizViewer), []);
  const { setPageContext, clearContext } = useAITutor();
  const isPreview = quizId === "preview";

  const [quiz] = useState(initialQuiz);
  const [started, setStarted] = useReaderOpen();
  // Quiz terminés depuis l'ouverture de la page : ajoutés aux essais enregistrés (relus seulement au rechargement).
  const [sessionAttempts, setSessionAttempts] = useState<AttemptSummary[]>([]);
  const attemptsHistory = isPreview ? [] : [...initialAttemptsHistory, ...sessionAttempts];
  const alreadyCompleted = !isPreview && (initialAlreadyCompleted || sessionAttempts.length > 0);
  const [attemptKey, setAttemptKey] = useState(0);
  const [recovery, setRecovery] = useState(initialRecovery);
  const [forceNewAttempt, setForceNewAttempt] = useState(false);
  const [openCorrection, setOpenCorrection] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!quiz) return;
    setPageContext({
      page: "quiz_detail",
      quizTitle: quiz.title,
    });
    return () => clearContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz]);

  // Load KaTeX for Math rendering on the landing page
  // Formules rendues en place, sans masquer la page (avant : opacité 0 puis 1,
  // la page « clignotait » à chaque mise à jour).
  useKatexIn(contentRef, [quiz, started]);

  if (!quiz) {
    return (
      <StateScreen emblem="quiz" title="Quiz introuvable" actions={[{ label: "Retour aux quiz", href: "/child/quiz" }]}>
        Ce quiz n&apos;existe pas ou n&apos;est plus disponible.
      </StateScreen>
    );
  }

  const questionCount = quiz.content_json?.length || 0;

  if (started) {
    return (
      <FullscreenViewer isPreview={isPreview} onClose={() => setStarted(false)}>
        <QuizViewer
          embedded
          key={attemptKey}
          quiz={quiz}
          forceNewAttempt={forceNewAttempt}
          openCorrection={openCorrection}
          recovery={recovery}
          bestScorePercent={attemptsHistory.length > 0 ? Math.max(...attemptsHistory.map((a) => a.score_percent ?? 0)) : undefined}
          onBack={() => setStarted(false)}
          attemptNumber={openCorrection ? Math.max(0, attemptsHistory.length - 1) : attemptsHistory.length}
          onComplete={(score, total, _time, saved) => {
            if (saved?.attempt) setRecovery(saved.recovery);
            const pct = total > 0 ? Math.round((score / total) * 100) : 0;
            setSessionAttempts((l) => [...l, saved?.attempt ?? { score_percent: pct, passed: total > 0 && pct >= passThreshold(quiz.min_score_percent), completed_at: new Date().toISOString() }]);
          }}
        />
      </FullscreenViewer>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <DetailBackButton isPreview={isPreview} />

      <div
        ref={contentRef}
        className={`bg-white rounded-[20px] shadow-lg border-2 ${difficultyBorderClass(quiz.difficulty_level)} overflow-hidden`}
      >
        <ContentHero emblem="quiz" image={quizThumbnailSrc(quiz.thumbnail_filename) ?? quiz.courses?.thumbnail_url} badge={quiz.courses?.title || "Évaluation"} title={quiz.title} />

        <div className="p-5 sm:p-8">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-grow">
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--greek-blue)] mb-4 flex items-center gap-2">
                <Emblem3D kind="quiz" size={32} float={false} />
                Défie tes connaissances
              </h2>
              <div className="prose max-w-none text-gray-600 leading-relaxed mb-6">
                <MathText text={quiz.description || "Prêt à tester tes connaissances ? Réponds correctement aux questions pour gagner des points."} />
              </div>

              <div className="mt-8 p-6 bg-[var(--greek-cream)] rounded-xl border border-[rgba(197,161,72,0.25)]">
                <h3 className="text-lg font-bold text-[var(--greek-blue)] mb-4">
                  Règles du quiz :
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-sm text-gray-600">Validation globale à la fin</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-sm text-gray-600">Score basé sur la précision</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-sm text-gray-600">Explications détaillées fournies</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-sm text-gray-600">Accumule des points XP</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full md:w-80 flex-shrink-0 max-md:order-first">
              <div className="bg-white rounded-xl p-6 border-2 border-[var(--greek-blue)]/10 shadow-sm sticky top-24">
                <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-4 text-center">
                  Prêt pour le défi ?
                </h3>

                <StartAttemptButton
                  limitReached={parseVariantId(quiz.id).variant ? sessionAttempts.length > 0 : !!quiz.max_attempts && countedAttempts(attemptsHistory) >= quiz.max_attempts}
                  label={alreadyCompleted ? "Recommencer le quiz" : "Démarrer le quiz"}
                  onStart={() => {
                    setOpenCorrection(false);
                    setForceNewAttempt(alreadyCompleted);
                    if (alreadyCompleted) setAttemptKey((k) => k + 1);
                    setStarted(true);
                  }}
                />
                {recovery && <div className="mt-3"><RecoveryCard offer={recovery} kind="quiz" /></div>}
                <AttemptsCounter used={countedAttempts(attemptsHistory)} max={quiz.max_attempts} />

                <div className="space-y-4 text-sm text-gray-600">
                  {(!!quiz.time_limit_minutes || !!quiz.estimated_time) && (
                    <div className="flex items-center justify-between border-b border-[rgba(197,161,72,0.25)] pb-2">
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4" /> {quiz.time_limit_minutes ? "Limite de temps" : "Temps estimé"}
                      </span>
                      <span className={`font-bold ${quiz.time_limit_minutes ? "text-red-500" : ""}`}>
                        {quiz.time_limit_minutes ? `${quiz.time_limit_minutes} min` : `${quiz.estimated_time} min`}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-b border-[rgba(197,161,72,0.25)] pb-2">
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4" /> Questions
                    </span>
                    <span className="font-bold">{questionCount}</span>
                  </div>
                  {!!quiz.difficulty_level && (
                    <div className="flex items-center justify-between border-b border-[rgba(197,161,72,0.25)] pb-2">
                      <span className="flex items-center gap-2">
                        <Trophy className="w-4 h-4" /> Difficulté
                      </span>
                      <DifficultyBadge level={quiz.difficulty_level} />
                    </div>
                  )}
                </div>

                <AttemptsHistory
                  attempts={attemptsHistory}
                  rowBgClass="bg-[var(--greek-cream)]"
                  showPending={false}
                  onViewCorrection={parseVariantId(quiz.id).variant ? undefined : () => { setForceNewAttempt(false); setOpenCorrection(true); setStarted(true); }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
