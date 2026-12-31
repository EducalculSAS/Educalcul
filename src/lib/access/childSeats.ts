/**
 * Qui garde l'accès quand la formule comprend moins d'enfants que le compte (ex. Family → Solo).
 * Formule payante : le parent choisit une fois, c'est définitif tant que la formule ne comprend pas tous les enfants.
 * Formule gratuite (résiliation, carte refusée) : le choix reste modifiable. Sans choix valable, personne n'entre.
 */
export interface SeatInput {
  childIds: number[];
  /** Enfants compris dans la formule (-1 = illimité). */
  max: number;
  paid: boolean;
  kept: number[];
  /** Le choix a été fait sous une formule payante. */
  locked: boolean;
}

export interface Seats {
  blocked: number[];
  needsChoice: boolean;
  canChange: boolean;
}

export function computeSeats({ childIds, max, paid, kept, locked }: SeatInput): Seats {
  if (max < 0 || childIds.length <= max) return { blocked: [], needsChoice: false, canChange: false };
  const usable = paid && !locked ? [] : kept.filter((id) => childIds.includes(id)).slice(0, max);
  return {
    blocked: childIds.filter((id) => !usable.includes(id)),
    needsChoice: usable.length < max,
    canChange: !paid && !locked && usable.length > 0,
  };
}

/** Choix envoyé par le parent : message d'erreur, ou null s'il est accepté. */
export function seatChoiceError(input: SeatInput, choice: number[]): string | null {
  const seats = computeSeats(input);
  if (!seats.needsChoice && !seats.canChange) return "Le choix est déjà fait et ne peut plus être modifié.";
  const unique = new Set(choice);
  if (unique.size !== choice.length || choice.length !== input.max || !choice.every((id) => input.childIds.includes(id))) {
    return `Choisissez ${input.max} enfant${input.max > 1 ? "s" : ""}.`;
  }
  if (input.locked && !input.kept.filter((id) => input.childIds.includes(id)).every((id) => unique.has(id))) {
    return "Un enfant déjà choisi ne peut pas être remplacé.";
  }
  return null;
}
