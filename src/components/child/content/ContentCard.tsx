import CrossMark from "@/components/ui/CrossMark";
import CheckMark from "@/components/ui/CheckMark";
import { plainMath } from "@/lib/plainMath";
import Image from "next/image";
import { Play, Lock, Clock } from "lucide-react";
import MathText from "@/components/MathText";
import GlassButton from "@/components/ui/GlassButton";
import { DIFFICULTY_LABELS, DIFFICULTY_TONES, normalizeDifficulty } from "@/lib/difficultyLevels";

export type ContentProgress = Record<string, { status: string; score: number; attempts: number }>;

/** Carte d'un exercice ou d'un quiz dans un catalogue : vignette facultative,
 * badges de difficulté et de résultat, texte, puis bouton (ou verrou selon la
 * formule). Les textes et routes propres à chaque contenu arrivent en props. */
export default function ContentCard({
  title, courseTitle, description, thumbnailSrc, thumbnailBgClass, difficultyLevel,
  progress, locked, href, startLabel, animationDelayMs,
}: {
  title: string;
  courseTitle?: string;
  /** Texte déjà complété par le texte par défaut du contenu. */
  description: string;
  thumbnailSrc?: string;
  /** Fond de la zone vignette (diffère entre exercices et quiz). */
  thumbnailBgClass: string;
  difficultyLevel?: string;
  progress?: ContentProgress[string];
  locked: boolean;
  href: string;
  /** Libellé du bouton quand le contenu n'a pas encore été fait (« Commencer », « Lancer le quiz »). */
  startLabel: string;
  animationDelayMs: number;
}) {
  const difficulty = normalizeDifficulty(difficultyLevel);
  const isRecovered = progress?.status === "recovered";
  const isPassed = progress?.status === "passed" || isRecovered;
  const isFailed = progress?.status === "failed";
  const isPending = progress?.status === "pending";
  const isDone = isPassed || isFailed || isPending;
  return (
    <div
      className={`group bg-white rounded-[20px] shadow-sm border-2 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full animate-fade-bounce ${locked ? "opacity-75" : ""} ${DIFFICULTY_TONES[difficulty].border}`}
      style={{ animationDelay: `${animationDelayMs}ms` }}
    >
      <div className={`relative overflow-hidden flex items-center justify-center ${thumbnailSrc ? `h-40 ${thumbnailBgClass}` : "h-14"}`}>
        {thumbnailSrc ? (
          <Image src={thumbnailSrc} alt={plainMath(title)} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover group-hover:scale-110 transition-transform duration-500" />
        ) : null}
        {isDone && progress && (
          <div className={`absolute top-4 left-4 flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${isPassed ? "bg-green-500 text-white" : isPending ? "bg-amber-100 text-amber-800" : "bg-red-500 text-white"}`}>
            {isPassed ? <CheckMark className="w-3 h-3" /> : isPending ? <Clock className="w-3 h-3" /> : <CrossMark className="w-3 h-3" />}
            {isRecovered ? "Rattrapé" : isPassed ? `Réussi ${progress.score}%` : isPending ? "En attente de correction" : `Échoué ${progress.score}%`}
            {progress.attempts > 0 && ` · ${progress.attempts} tentative${progress.attempts > 1 ? "s" : ""}`}
          </div>
        )}
        <div
          className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold shadow-sm ${DIFFICULTY_TONES[difficulty].pill}`}
        >
          {DIFFICULTY_LABELS[difficulty]}
        </div>
      </div>

      <div className={`px-6 pb-6 flex flex-col flex-grow ${thumbnailSrc ? "pt-6" : "pt-1"}`}>
        {courseTitle && (
          <p className="mb-2 text-xs font-bold text-[var(--greek-gold)] line-clamp-1"><MathText text={courseTitle} /></p>
        )}
        <h3 className="text-xl font-bold text-[var(--greek-blue)] mb-2 line-clamp-2"><MathText text={title} /></h3>
        <p className="text-gray-600 text-sm mb-6 line-clamp-3 flex-grow">
          <MathText text={description} />
        </p>
        <div className="mt-auto">
          {locked ? (
            <p className="flex items-center justify-center gap-2 rounded-full border border-[rgba(197,161,72,0.25)] bg-[var(--greek-cream)]/60 px-4 py-2 text-xs font-semibold text-gray-500 text-center">
              <Lock className="w-4 h-4 shrink-0" />
              Dans une autre formule. Demande à tes parents !
            </p>
          ) : (
            <GlassButton
              href={href}
              variant="navy" fullWidth size="sm"
            >
              <Play className="w-4 h-4 fill-current" />
              {isDone ? "Recommencer" : startLabel}
            </GlassButton>
          )}
        </div>
      </div>
    </div>
  );
}
