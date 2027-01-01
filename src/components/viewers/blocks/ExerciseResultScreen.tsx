"use client";
 
import CheckMark from "@/components/ui/CheckMark";
import { Trophy, RotateCcw } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import RecoveryCard from "@/components/child/content/RecoveryCard";
import type { RecoveryOffer } from "@/lib/recovery";
import ResultScreen from "@/components/viewers/blocks/ResultScreen";
import { ungradedNote } from "@/lib/ungraded";
import type { Page } from "@/components/admin/ExerciseBuilder";

type ExerciseResultScreenProps = {
  passed: boolean;
  manual: boolean;
  exercise: { id?: string; title: string; description?: string | null; content_json: Page[] | null; grading_type?: 'auto' | 'ai' | 'manual'; level?: string; type?: string; difficulty_level?: string; course_id?: string | number | null; courses?: { title?: string; subject?: string; level?: string; } | null; min_score_percent?: number | null; max_attempts?: number | null; time_limit_minutes?: number | null; };
  onRestart: (() => void) | undefined;
  restartBlocked: boolean | undefined;
  answeredCount: number;
  /** Questions que rien n'a pu corriger (voir lib/ungraded.ts). */
  ungraded: number;
  mins: number;
  score: number;
  totalPoints: number;
  percentage: number;
  bestScorePercent: number | undefined;
  threshold: number;
  setExerciseCompleted: React.Dispatch<React.SetStateAction<boolean>>;
  setShowReview: React.Dispatch<React.SetStateAction<boolean>>;
  setCurrentScreenIndex: React.Dispatch<React.SetStateAction<number>>;
  isPreview: boolean;
  /** Voir lib/attemptNote.ts et lib/recovery.ts. */
  notice?: string | null;
  recovery?: RecoveryOffer;
  recovered?: boolean;
};

export default function ExerciseResultScreen(props: ExerciseResultScreenProps) {
  const { passed, manual, ungraded, exercise, onRestart, restartBlocked, answeredCount, mins, score, totalPoints, percentage, bestScorePercent, threshold, setExerciseCompleted, setShowReview, setCurrentScreenIndex, isPreview } = props;
  const time = { value: mins > 0 ? `${mins} min` : "< 1 min", sub: "temps passé" };
  return (
    <ResultScreen
      title={exercise.title}
      notice={props.notice}
      recovered={props.recovered}
      emblem={passed ? "trophy" : "pencil"}
      badgeGold={passed || manual}
      badge={manual ? <><CheckMark className="w-3.5 h-3.5" /> Copie envoyée</> : ungraded && !totalPoints ? "Non noté" : passed ? <><Trophy className="w-3.5 h-3.5" /> Exercice réussi</> : <><RotateCcw className="w-3.5 h-3.5" /> {percentage >= threshold - 20 ? "Presque !" : "À retenter"}</>}
      heading={manual ? "Merci" : passed ? "Félicitations" : "Bel effort"}
      message={manual
        ? "Tes réponses sont enregistrées. Ton professeur va les corriger : tu verras ta note dès que ce sera fait."
        : ungraded && !totalPoints ? ungradedNote(ungraded) : passed
          ? <>Exercice réussi. Consulte ta correction{onRestart && !restartBlocked ? " ou refais-le pour battre ton score" : ""} ! {ungradedNote(ungraded)}</>
          : <>{percentage >= threshold - 20 ? "Il te manque un peu pour le valider." : "Pas encore validé, c'est normal en apprenant."} Regarde la correction pour comprendre tes erreurs : tu vas y arriver ! {ungradedNote(ungraded)}</>}
      stats={manual
        ? [{ value: `${answeredCount}`, sub: "questions envoyées" }, time]
        : [{ value: `${score}/${totalPoints}`, sub: "points obtenus" }, time, { value: `${percentage}%`, sub: "réussite" }]}
      passed={passed}
      percentage={percentage}
      threshold={threshold}
      bestScorePercent={manual ? undefined : bestScorePercent}
      showGoal={!manual}
      actions={<>
        {props.recovery && <RecoveryCard offer={props.recovery} kind="exercice" />}
        {!manual && (
          <GlassButton
            onClick={() => {
              setExerciseCompleted(false);
              setShowReview(true);
              setCurrentScreenIndex(0);
            }}
            variant="navy"
            fullWidth
            className="font-bold text-base"
          >
            Voir la correction
          </GlassButton>
        )}
        {onRestart && !isPreview && !restartBlocked && (
          <>
            <GlassButton onClick={onRestart} variant="navy" fullWidth className="font-bold text-base">
              <RotateCcw className="w-4 h-4" /> Refaire l&apos;exercice
            </GlassButton>
            {!!exercise.max_attempts && (
              <p className="text-xs text-gray-500 text-center -mt-1">Un nouvel essai utilisera une de tes tentatives.</p>
            )}
          </>
        )}
        {onRestart && !isPreview && restartBlocked && (
          <p className="text-xs text-gray-500 text-center">Tu as utilisé tous tes essais pour cet exercice.</p>
        )}
        {exercise.id === "demo" ? (
          <>
            {onRestart && (
              <GlassButton onClick={onRestart} variant="outline" fullWidth className="font-bold text-base">
                <RotateCcw className="w-4 h-4" /> Recommencer
              </GlassButton>
            )}
            <GlassButton href="/auth/inscription" variant="navy" fullWidth className="font-bold text-base">
              Essayer gratuitement
            </GlassButton>
          </>
        ) : (
          <GlassButton href={exercise.course_id ? `/child/exercises?course=${exercise.course_id}` : "/child/exercises"} variant="outline" fullWidth className="font-bold text-base">
            Retour aux exercices
          </GlassButton>
        )}
      </>}
    />
  );
}
