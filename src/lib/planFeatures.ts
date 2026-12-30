import { DIFFICULTY_LABELS } from "@/lib/difficultyLevels";
import { periodSuffix } from "@/lib/billingPeriods";
import { planFeaturesOf, rulesFromPlan, type PlanLike, type PlanRules } from "@/lib/access/rules";

/** Lignes des tableaux de formules (/tarifs, choix de formule) : tout vient des règles appliquées par le serveur. */
export interface FeatureValue { label: string; included: boolean }

const NONE: FeatureValue = { label: "", included: false };
const text = (label: string): FeatureValue => ({ label, included: true });
const flag = (on: boolean): FeatureValue => (on ? text("Inclus") : NONE);
const count = (n: number, unit: string, unlimited = "Illimité"): FeatureValue => (n === 0 ? NONE : text(n < 0 ? unlimited : `${n} ${unit}`));

function courses({ courses_per_chapter: c, lessons_per_course: l }: PlanRules): FeatureValue {
  if (c === 0 || l === 0) return NONE;
  if (c < 0 && l < 0) return text("Tous");
  const lessons = l < 0 ? "" : l === 1 ? "1re leçon" : `${l} premières leçons`;
  const scope = c < 0 ? "tous les cours" : c === 1 ? "1er cours de chaque chapitre" : `${c} premiers cours par chapitre`;
  return text(lessons ? `${lessons}, ${scope}` : scope);
}

/** Les contours et couleurs réellement donnés ; l'ancienne case « avatars » ne compte que sans liste enregistrée. */
function hasCosmetics(f: Record<string, unknown>): boolean {
  const lists = [f.cosmetic_borders, f.cosmetic_colors].filter(Array.isArray) as unknown[][];
  return lists.length ? lists.some((l) => l.length > 0) : !!f.custom_avatars;
}

export const FEATURE_ROWS: { key: string; label: string; tip?: string; value: (rules: PlanRules, features: Record<string, unknown>) => FeatureValue }[] = [
  { key: "max_children", label: "Enfants", tip: "Profils enfants actifs simultanément", value: (r) => text(r.max_children < 0 ? "Illimité" : `${r.max_children} enfant${r.max_children > 1 ? "s" : ""}`) },
  { key: "courses", label: "Cours", tip: "Un chapitre = un dossier de cours", value: courses },
  { key: "exercises", label: "Exercices", value: (r) => count(r.exercises_per_course, "par cours ouvert", "Tous") },
  { key: "calia", label: "Questions à Calia / jour", tip: "Messages envoyés à l'assistante pédagogique IA", value: (r) => count(r.calia_messages_per_day, "/ jour") },
  { key: "quizzes", label: "Quiz", value: (r) => count(r.quizzes_per_course, "par cours ouvert", "Tous") },
  { key: "difficulty", label: "Difficulté des exercices", tip: "Facile / Moyen / Avancé / Difficile", value: (r) => text(`Jusqu'à ${DIFFICULTY_LABELS[r.difficulty_max]}`) },
  { key: "calia_classe", label: "Calia en classe", tip: "L'IA enseigne à l'oral, comme un vrai prof, directement dans le cours", value: (r) => count(r.calia_classe_turns_per_day, "échanges / jour", "Inclus") },
  { key: "minigames", label: "Mini-jeux", value: (r) => count(r.minigames_per_day, "par jour") },
  { key: "exams", label: "Sujets d'examen", value: (r) => flag(r.exams) },
  { key: "reports", label: "Rapports détaillés", tip: "Suivi détaillé et analyse de chaque enfant", value: (r) => flag(r.reports) },
  { key: "cosmetics", label: "Avatars & cosmétiques", tip: "Contours et couleurs de nom exclusifs", value: (_, f) => flag(hasCosmetics(f)) },
  { key: "priority_support", label: "Support prioritaire", tip: "Vos demandes passent avant les autres", value: (r) => flag(r.priority_support) },
];

export function featureValue(key: string, plan: PlanLike): FeatureValue {
  return FEATURE_ROWS.find((r) => r.key === key)?.value(rulesFromPlan(plan), planFeaturesOf(plan)) ?? NONE;
}

export const intervalLabel = periodSuffix;
