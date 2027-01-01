import type { RecoveryOffer } from "@/lib/recovery";

/** Résumé d'une tentative d'exercice ou de quiz, tel qu'affiché dans l'historique de l'élève. */
export interface AttemptSummary {
  score_percent: number | null;
  passed: boolean | null;
  pending?: boolean;
  /** Essai fait après la note (voir lib/attemptNote.ts). */
  training?: boolean;
  training_percent?: number | null;
  /** Raté validé par un contenu similaire réussi (voir lib/recovery.ts). */
  recovered?: boolean;
  /** Essai fait sur la variante (voir lib/variants.ts). */
  variant?: boolean;
  completed_at: string;
}

/** Réponse de /api/child/activities pour un essai terminé. */
export interface SavedAttempt {
  attempt?: AttemptSummary;
  /** Voir attemptNotice (lib/attemptNote.ts). */
  notice?: string | null;
  /** Après un raté seulement. */
  recovery?: RecoveryOffer;
  /** Le raté a été rattrapé : l'écran de fin ne dit plus « pas validé ». */
  recovered?: boolean;
}
