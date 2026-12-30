import { ADMIN_RULES, FREE_RULES, RULE_FIELDS, rulesFromPlan, type PlanLike, type PlanRules, planFeaturesOf } from "@/lib/access/rules";

/** Préréglages et comparaisons de l'écran des restrictions. */

export const PRESETS: { id: string; label: string; rules: PlanRules }[] = [
  { id: "gratuit", label: "Gratuit habituel", rules: FREE_RULES },
  {
    id: "strict",
    label: "Découverte stricte",
    rules: { ...FREE_RULES, exercises_per_course: 1, quizzes_per_course: 0, reviews_per_day: 5, calia_messages_per_day: 0, ai_corrections_per_day: 3, minigames_per_day: 1 },
  },
  {
    id: "essai",
    label: "Essai large",
    rules: { ...FREE_RULES, courses_per_chapter: 2, lessons_per_course: -1, exercises_per_course: 3, quizzes_per_course: 2, minigames_per_day: 3, calia_messages_per_day: 10 },
  },
  { id: "tout", label: "Tout ouvert", rules: { ...ADMIN_RULES, max_children: 1 } },
];

/** Un préréglage ne change pas le nombre d'enfants : c'est la formule (Solo, Family) qui le fixe. */
export const applyPreset = (preset: PlanRules, current: PlanRules): PlanRules => ({ ...preset, max_children: current.max_children });

/** Droits d'une formule sans aucun réglage à la main (« remise à zéro »). */
export const defaultRules = (plan: PlanLike): PlanRules => rulesFromPlan({ price: plan.price, features: { ...planFeaturesOf(plan), rules: {} } });

export const changedFields = (a: PlanRules, b: PlanRules) => RULE_FIELDS.filter((f) => a[f.key] !== b[f.key]);

export const sameRules = (a: PlanRules, b: PlanRules) => changedFields(a, b).length === 0;
