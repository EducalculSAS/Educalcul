import { TERMINALE_TRACKS, applySpecialtyChoice, type TrackOption, PREMIERE_TRACKS } from "@/lib/specialties";

/**
 * Passage automatique à la classe supérieure. Les niveaux qui se ramifient
 * (sortie de Seconde : choix d'une spécialité
 * maths ; Première sans spécialité) n'ont pas de "suivant"
 * automatique — un adulte doit choisir la voie manuellement dans ce cas.
 */
const NEXT_GRADE: Record<string, string | null> = {
  cp: "ce1",
  ce1: "ce2",
  ce2: "cm1",
  cm1: "cm2",
  cm2: "6eme",
  "6eme": "5eme",
  "5eme": "4eme",
  "4eme": "3eme",
  "3eme": "2nde",
  "2nde": null, // choix de spécialité requis, pas d'avancement automatique
  "1ere-generale": null, // voie à choisir en Terminale (maths complémentaires ou non) : un adulte décide
  "1ere-generale-maths": "terminale-generale-maths",
  "terminale-generale-maths": null,
  "terminale-generale-expertes": null,
  "terminale-generale-complementaires": null,
};

export function getNextGrade(current: string | null | undefined): string | null {
  if (!current) return null;
  return NEXT_GRADE[current] ?? null;
}

/** Classes d'où l'on ne passe qu'après un choix de voie (fait par l'élève à sa connexion suivante). */
const CHOICE_LEVELS = new Set(["2nde", "1ere-generale"]);

export function needsGradeChoice(level: string | null | undefined): boolean {
  return !!level && CHOICE_LEVELS.has(level);
}

/** Voies proposées à l'élève qui doit choisir : la Première après la 2nde, la Terminale après la Première sans spécialité. */
export function gradeChoiceTracks(level: string | null | undefined): TrackOption[] {
  if (level === "2nde") return PREMIERE_TRACKS;
  return level === "1ere-generale" ? TERMINALE_TRACKS : [];
}

/** Valide le choix de passage ; renvoie la nouvelle classe et les niveaux en plus. */
export function resolveGradeChoice(
  level: string | null | undefined,
  extraLevels: string[] | null | undefined,
  choice: unknown,
  expertes: unknown,
): { error: string } | { gradeLevel: string; extraLevels: string[] } {
  const track = gradeChoiceTracks(level).find((t) => t.level === choice)?.level;
  if (!track) return { error: "Choix invalide" };
  // La voie choisie appartient à l'année suivante : ses règles (maths expertes) sont celles de cette année-là.
  return applySpecialtyChoice(track, extraLevels, track, expertes);
}

/**
 * Annulation d'un passage : vrai si l'élève a déjà fait lui-même le choix demandé, qu'il faut alors garder.
 * En Première sans spécialité, on exige en plus la date du choix : les anciens passages avançaient ces
 * élèves automatiquement (sans choix), et ceux-là doivent bien être restaurés.
 */
export function keepsOwnChoice(
  previousLevel: string | null,
  now: { needs_grade_choice: boolean | null; specialties_chosen_at: string | null },
): boolean {
  if (!needsGradeChoice(previousLevel) || now.needs_grade_choice !== false) return false;
  return previousLevel === "2nde" || !!now.specialties_chosen_at;
}
