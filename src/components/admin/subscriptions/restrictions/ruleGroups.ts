import type { RuleField, RuleKey } from "@/lib/access/rules";
import type { EmblemKind } from "@/components/Emblem3D";

export const RULE_GROUPS: { id: RuleField["group"]; label: string; emblem: EmblemKind }[] = [
  { id: "contenus", label: "Cours, exercices, quiz", emblem: "book" },
  { id: "jeux", label: "Examens, révisions, jeux", emblem: "gamepad" },
  { id: "calia", label: "Calia et IA", emblem: "chat" },
  { id: "famille", label: "Famille et suivi", emblem: "family" },
];

/** Ce que chaque réglage fait exactement, tel que le serveur l'applique. */
export const RULE_HINTS: Partial<Record<RuleKey, string>> = {
  courses_per_chapter: "Les premiers de chaque dossier, dans l'ordre réglé dans les cours.",
  lessons_per_course: "Au-delà, seuls les titres des leçons sont envoyés.",
  exercises_per_course: "Dès qu'une limite s'applique, un exercice sans cours est fermé.",
  quizzes_per_course: "Dès qu'une limite s'applique, un quiz sans cours est fermé.",
  minigames_per_day: "Jeux différents ; rejouer le même ne compte pas.",
  minigames_full_sheet: "Sinon, moins de questions par jeu.",
  calia_classe_turns_per_day: "Un échange : une réponse de l'élève et celle de Calia.",
  reports: "Bulletin et analyse de l'enfant. L'e-mail hebdomadaire n'est pas concerné.",
};
