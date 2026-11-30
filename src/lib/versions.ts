/**
 * Historique des versions des contenus (exercices, quiz, cours). Avant toute modification du titre, de la description ou du
 * contenu, un déclencheur de la base garde l'ancienne version 30 jours (15 au plus par élément) : un écrasement par erreur
 * (import d'un fichier, éditeur ouvert sur le mauvais élément…) se rattrape en remettant la version d'avant.
 */

export type VersionKind = "exercise" | "quiz" | "course";

export const VERSION_KINDS: readonly VersionKind[] = ["exercise", "quiz", "course"];

export const VERSION_RETENTION_DAYS = 30;
export const VERSION_MAX_PER_ITEM = 15;

export const isVersionKind = (v: unknown): v is VersionKind => typeof v === "string" && (VERSION_KINDS as readonly string[]).includes(v);

export interface ContentVersion {
  id: string;
  saved_at: string;
  purge_at: string;
  title: string | null;
  /** Nombre de questions (exercice, quiz) ou de leçons (cours) de cette version. */
  item_count: number;
  /** Début du contenu, pour reconnaître la version. */
  excerpt: string | null;
}

/** « 3 questions », « 1 leçon », « vide » : ce que contenait une version. */
export function versionSizeLabel(kind: VersionKind, count: number): string {
  if (!count) return "vide";
  const noun = kind === "course" ? "leçon" : "question";
  return `${count} ${noun}${count > 1 ? "s" : ""}`;
}
