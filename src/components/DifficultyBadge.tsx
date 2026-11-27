import { DIFFICULTY_LABELS, DIFFICULTY_TONES, normalizeDifficulty } from "@/lib/difficultyLevels";

/** Pastille de difficulté (Facile / Moyen / Avancé / Difficile), même teinte que le contour des cartes. */
export default function DifficultyBadge({ level, className = "" }: { level: string | null | undefined; className?: string }) {
  if (!level) return null;
  const tone = normalizeDifficulty(level);
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${DIFFICULTY_TONES[tone].pill} ${className}`}>
      {DIFFICULTY_LABELS[tone]}
    </span>
  );
}
