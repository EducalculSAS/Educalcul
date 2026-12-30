import { DIFFICULTY_LABELS } from "@/lib/difficultyLevels";
import type { PlanRules, RuleField } from "@/lib/access/rules";

/** Les règles d'une formule dites en français, pour l'écran admin. */

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;

export function ruleValueText(field: RuleField, value: PlanRules[keyof PlanRules]): string {
  if (field.kind === "flag") return value ? "Oui" : "Non";
  if (field.kind === "difficulty") return DIFFICULTY_LABELS[value as PlanRules["difficulty_max"]];
  if (value === -1) return "Illimité";
  return value === 0 ? "Aucun" : String(value);
}

function courseSentence({ courses_per_chapter: c, lessons_per_course: l }: PlanRules): string {
  if (c === 0 || l === 0) return "Aucune leçon de cours.";
  const scope = c < 0 ? "tous les cours" : c === 1 ? "le 1er cours de chaque chapitre" : `les ${c} premiers cours de chaque chapitre`;
  const lessons = l < 0 ? "en entier" : l === 1 ? "première leçon seulement" : `${l} premières leçons`;
  return `Cours : ${scope}, ${lessons}.`;
}

function itemSentence(noun: "exercice" | "quiz", max: number, coursesLimited: boolean): string {
  const many = noun === "quiz" ? "quiz" : "exercices";
  if (max === 0) return `${noun === "quiz" ? "Aucun quiz" : "Aucun exercice"}.`;
  const where = coursesLimited ? "de chaque cours ouvert" : "de chaque cours";
  if (max < 0) return coursesLimited ? `Tous les ${many} des cours ouverts (rien hors de ces cours).` : `Tous les ${many}.`;
  return max === 1 ? `Le 1er ${noun} ${where}.` : `Les ${max} premiers ${many} ${where}.`;
}

function daily(n: number, one: string, unlimited: string, none: string, many?: string): string {
  if (n === 0) return none;
  return n < 0 ? unlimited : `${plural(n, one, many)} par jour.`;
}

export function describeRules(r: PlanRules): string[] {
  const limited = r.courses_per_chapter >= 0;
  return [
    courseSentence(r),
    itemSentence("exercice", r.exercises_per_course, limited),
    itemSentence("quiz", r.quizzes_per_course, limited),
    r.difficulty_max === "difficile" ? "Toutes les difficultés." : `Difficulté jusqu'à « ${DIFFICULTY_LABELS[r.difficulty_max]} ».`,
    r.exams ? "Sujets d'examen ouverts." : "Pas de sujets d'examen.",
    daily(r.reviews_per_day, "question à revoir", "Révisions illimitées.", "Pas de révisions.", "questions à revoir"),
    `${daily(r.minigames_per_day, "mini-jeu", "Mini-jeux illimités.", "Pas de mini-jeux.", "mini-jeux")}${r.minigames_per_day === 0 ? "" : r.minigames_full_sheet ? " Fiches complètes." : " Fiches raccourcies."}`,
    daily(r.calia_messages_per_day, "question à Calia", "Questions à Calia illimitées.", "Pas de questions à Calia.", "questions à Calia"),
    daily(r.calia_classe_turns_per_day, "échange en classe avec Calia", "Calia en classe sans limite.", "Pas de Calia en classe.", "échanges en classe avec Calia"),
    daily(r.ai_corrections_per_day, "correction par l'IA", "Corrections par l'IA illimitées.", "Pas de correction par l'IA.", "corrections par l'IA"),
    `Compte parent : ${r.max_children < 0 ? "enfants illimités" : plural(r.max_children, "enfant")}, ${r.reports ? "rapports détaillés" : "pas de rapports détaillés"}${r.priority_support ? ", support prioritaire" : ""}.`,
  ];
}
