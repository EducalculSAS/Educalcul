"use client";

import CheckMark from "@/components/ui/CheckMark";
import MathText from "@/components/MathText";
import Emblem3D from "@/components/Emblem3D";
import StateScreen from "@/components/StateScreen";
import { isRecord, parseList } from "@/lib/validate";
import { hintSchema } from "@/lib/schemas";
import type { AttemptSummary, SavedAttempt } from "@/types/attempts";
import RecoveryCard from "@/components/child/content/RecoveryCard";
import { extractExerciseContent } from "@/lib/exerciseContextText";
import { useKatexIn } from "@/lib/useKatexIn";
import { useState, useEffect, useRef } from "react";
import { Clock, HelpCircle } from "lucide-react";
import type { ExerciseViewerProps } from "@/components/viewers/ExerciseViewer";
import dynamic from "next/dynamic";
import { preloadWhenIdle } from "@/lib/preloadWhenIdle";

// Le lecteur (formules, figures, correction) ne sert qu'après « Commencer » : chargé à part pour que la page d'aperçu
// s'affiche vite sur téléphone, puis préchargé pendant les temps morts pour que le clic reste instantané.
const loadExerciseViewer = () => import("@/components/viewers/ExerciseViewer");
const ExerciseViewer = dynamic(loadExerciseViewer, { ssr: false, loading: () => <AppLoader /> });
import AppLoader from "@/components/AppLoader";
import { difficultyBorderClass } from "@/lib/difficultyLevels";
import DifficultyBadge from "@/components/DifficultyBadge";
import { passThreshold } from "@/lib/scorePercent";
import { countedAttempts, parseVariantId } from "@/lib/variants";
import { FullscreenViewer, useReaderOpen, DetailBackButton, ContentHero, StartAttemptButton, AttemptsCounter, AttemptsHistory } from "@/components/child/content/DetailParts";
import { useAITutor } from "@/contexts/AITutorContext";

/** Exercice tel que chargé par la page serveur : ce que lit le lecteur, plus quelques champs d'affichage (certains viennent d'anciennes versions). */
export type ExerciseDetail = ExerciseViewerProps["exercise"] & { question?: string | null; course_title?: string; estimated_time?: number | null; thumbnail_url?: string | null };

/** Page de détail exercice : le contenu (déjà purgé des réponses côté
 * serveur) et l'historique de tentatives arrivent en props quand id !==
 * "preview" (aperçu admin transmis via une ligne content_previews, cf. la
 * page serveur). */
export default function ExerciseDetailClient({
  exerciseId,
  initialExercise,
  initialAttemptsHistory,
  initialAlreadyCompleted,
  initialRecovery,
}: {
  exerciseId: string;
  initialExercise: ExerciseDetail | null;
  initialAttemptsHistory: AttemptSummary[];
  initialAlreadyCompleted: boolean;
  initialRecovery?: SavedAttempt["recovery"];
}) {
  useEffect(() => preloadWhenIdle(loadExerciseViewer), []);
  const { setPageContext, clearContext } = useAITutor();
  const isPreview = exerciseId === "preview";

  const [exercise] = useState(initialExercise);
  const [started, setStarted] = useReaderOpen();
  const savedAttempts = isPreview ? [] : initialAttemptsHistory;
  const alreadyCompleted = isPreview ? false : initialAlreadyCompleted;
  const [attemptKey, setAttemptKey] = useState(0);
  const [recovery, setRecovery] = useState(initialRecovery);
  const [forceNewAttempt, setForceNewAttempt] = useState(false);
  const [openCorrection, setOpenCorrection] = useState(false);
  // Parties terminées depuis l'ouverture de la page : elles s'ajoutent aux essais déjà enregistrés
  // (la liste serveur n'est relue qu'au rechargement), pour la limite de tentatives et « Refaire ».
  const [sessionAttempts, setSessionAttempts] = useState<AttemptSummary[]>([]);
  const attemptsHistory = [...savedAttempts, ...sessionAttempts];
  const attemptsUsed = countedAttempts(attemptsHistory);
  const maxAttempts: number | null = exercise?.max_attempts ?? null;
  // La variante de rattrapage n'a qu'une chance, qui ne compte pas dans les tentatives du contenu d'origine.
  const isVariant = !!exercise && parseVariantId(exercise.id).variant;
  const limitReached = isVariant ? sessionAttempts.length > 0 : !!maxAttempts && attemptsUsed >= maxAttempts;
  const completedBefore = alreadyCompleted || sessionAttempts.length > 0;
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exercise) return;
    let questionText = extractExerciseContent(exercise.content_json, { includePlaceholder: true });
    if (!questionText && (exercise.question || exercise.description)) {
      questionText = (exercise.question || exercise.description || "").slice(0, 1000);
    }
    const hints = parseList(hintSchema, isRecord(exercise.content_json) ? exercise.content_json.hints : [], "exercise.hints")
      .map((h) => (typeof h === "string" ? h : h.text || h.hint || ""))
      .filter((h) => h.length > 0)
      .slice(0, 3);

    setPageContext({
      page: "exercise_detail",
      exerciseTitle: exercise.title || "Exercice sans titre",
      exerciseDifficulty: exercise.difficulty_level || "moyen",
      exerciseQuestion: questionText,
      exerciseType: exercise.type || "standard",
      exerciseHints: hints,
      courseTitle: exercise.courses?.title || exercise.course_title,
      courseSubject: exercise.courses?.subject || "Mathématiques",
      courseLevel: exercise.courses?.level || exercise.level,
    });
    return () => clearContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise]);

  // Load KaTeX for Math rendering on the landing page
  // Formules rendues en place, sans masquer la page (avant : opacité 0 puis 1,
  // la page « clignotait » à chaque mise à jour).
  useKatexIn(contentRef, [exercise, started]);

  if (!exercise) {
    return (
      <StateScreen emblem="pencil" title="Exercice introuvable" actions={[{ label: "Retour aux exercices", href: "/child/exercises" }]}>
        Cet exercice n&apos;existe pas ou n&apos;est plus disponible.
      </StateScreen>
    );
  }

  if (started) {
    return (
      <FullscreenViewer isPreview={isPreview} onClose={() => setStarted(false)}>
        <ExerciseViewer
          embedded
          key={attemptKey}
          exercise={exercise}
          forceNewAttempt={forceNewAttempt}
          openCorrection={openCorrection}
          recovery={recovery}
          onRestart={isPreview || isVariant ? undefined : () => {
            if (limitReached) return;
            setOpenCorrection(false);
            setForceNewAttempt(true);
            setAttemptKey((k) => k + 1);
          }}
          restartBlocked={limitReached}
          bestScorePercent={attemptsHistory.length > 0 ? Math.max(...attemptsHistory.map((a) => a.score_percent ?? 0)) : undefined}
          onBack={() => setStarted(false)}
          attemptNumber={openCorrection ? Math.max(0, attemptsUsed - 1) : attemptsUsed}
          onComplete={(score, total, saved) => {
            if (saved?.attempt) setRecovery(saved.recovery);
            // Correction manuelle : pas de note tant que l'enseignant n'a pas corrigé.
            if (exercise.grading_type === "manual") {
              setSessionAttempts((l) => [...l, saved?.attempt ?? { score_percent: null, passed: null, pending: true, completed_at: new Date().toISOString() }]);
              return;
            }
            const pct = total > 0 ? Math.round((score / total) * 100) : 100;
            setSessionAttempts((l) => [...l, saved?.attempt ?? { score_percent: pct, passed: pct >= passThreshold(exercise.min_score_percent), completed_at: new Date().toISOString() }]);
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
        className={`bg-white rounded-[20px] shadow-lg border-2 ${difficultyBorderClass(exercise.difficulty_level)} overflow-hidden`}
      >
        <ContentHero emblem="pencil" image={exercise.thumbnail_url || (exercise.courses as { thumbnail_url?: string | null } | undefined)?.thumbnail_url} badge={exercise.courses?.title || "Mathématiques"} title={exercise.title} />

        <div className="p-5 sm:p-8">
          <div className="flex flex-col md:flex-row gap-8">
            <div className="flex-grow">
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--greek-blue)] mb-4 flex items-center gap-2">
                <Emblem3D kind="pencil" size={32} float={false} />
                Objectifs de l&apos;exercice
              </h2>
              <div className="prose max-w-none text-gray-600 leading-relaxed mb-6">
                <MathText text={exercise.description || "Entraîne-toi sur ce sujet pour maîtriser tes compétences."} />
              </div>

              <div className="mt-8 p-6 bg-[var(--greek-cream)] rounded-xl border border-[rgba(197,161,72,0.25)]">
                <h3 className="text-lg font-bold text-[var(--greek-blue)] mb-4">
                  Ce que tu vas pratiquer :
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" />
                    <span className="text-sm text-gray-600">Application directe du cours</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" />
                    <span className="text-sm text-gray-600">Résolution de problèmes concrets</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" />
                    <span className="text-sm text-gray-600">Auto-correction et feedback immédiat</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckMark className="w-5 h-5 shrink-0 mt-0.5" />
                    <span className="text-sm text-gray-600">Préparation aux évaluations supérieures</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full md:w-80 flex-shrink-0 max-md:order-first">
              <div className="bg-[var(--greek-cream)] rounded-xl p-6 border border-[rgba(197,161,72,0.25)] sticky top-24">
                <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-4 text-center">
                  Prêt à t&apos;entraîner ?
                </h3>

                <StartAttemptButton
                  limitReached={limitReached}
                  label={completedBefore ? "Recommencer l'exercice" : "Commencer l'exercice"}
                  onStart={() => {
                    setOpenCorrection(false);
                    setForceNewAttempt(completedBefore);
                    if (completedBefore) setAttemptKey((k) => k + 1);
                    setStarted(true);
                  }}
                />
                {recovery && <div className="mt-3"><RecoveryCard offer={recovery} kind="exercice" /></div>}
                <AttemptsCounter used={attemptsUsed} max={exercise.max_attempts} />

                <div className="space-y-4 text-sm text-gray-600">
                  {!!exercise.estimated_time && (
                    <div className="flex items-center justify-between border-b border-[rgba(197,161,72,0.25)] pb-2">
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4" /> Durée estimée
                      </span>
                      <span className="font-bold">{exercise.estimated_time} min</span>
                    </div>
                  )}
                  {!!exercise.difficulty_level && (
                    <div className="flex items-center justify-between border-b border-[rgba(197,161,72,0.25)] pb-2">
                      <span className="flex items-center gap-2">
                        <HelpCircle className="w-4 h-4" /> Difficulté
                      </span>
                      <DifficultyBadge level={exercise.difficulty_level} />
                    </div>
                  )}
                </div>

                <AttemptsHistory
                  attempts={attemptsHistory}
                  rowBgClass="bg-white"
                  showPending
                  onViewCorrection={isVariant ? undefined : () => { setForceNewAttempt(false); setOpenCorrection(true); setStarted(true); }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
