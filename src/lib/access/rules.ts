import { DIFFICULTY_LEVELS, normalizeDifficulty, type DifficultyLevel } from "@/lib/difficultyLevels";

/**
 * Ce qu'une formule ouvre. Seule définition des droits : le serveur (access/content, access/quota), le site
 * (/tarifs, choix de formule) et l'admin lisent ces règles. Enregistrées dans `subscription_plans.features.rules`.
 * Nombres : -1 = illimité, 0 = aucun. « Chapitre » = dossier de cours ; « premiers » = ordre réglé dans l'admin.
 */
export interface PlanRules {
  courses_per_chapter: number;
  lessons_per_course: number;
  exercises_per_course: number;
  quizzes_per_course: number;
  difficulty_max: DifficultyLevel;
  exams: boolean;
  reviews_per_day: number;
  minigames_per_day: number;
  minigames_full_sheet: boolean;
  calia_messages_per_day: number;
  calia_classe_turns_per_day: number;
  ai_corrections_per_day: number;
  max_children: number;
  reports: boolean;
  priority_support: boolean;
}

export type RuleKey = keyof PlanRules;

/** La formule gratuite (aussi : aucun abonnement, ou abonnement terminé). */
export const FREE_RULES: PlanRules = {
  courses_per_chapter: 1,
  lessons_per_course: 1,
  exercises_per_course: 2,
  quizzes_per_course: 1,
  difficulty_max: "difficile",
  exams: false,
  reviews_per_day: -1,
  minigames_per_day: 1,
  minigames_full_sheet: false,
  calia_messages_per_day: 5,
  calia_classe_turns_per_day: 0,
  ai_corrections_per_day: -1,
  max_children: 1,
  reports: false,
  priority_support: false,
};

/** Élève dont l'accès est en pause (enfant en trop) : rien n'est ouvert. */
export const BLOCKED_RULES: PlanRules = {
  ...FREE_RULES,
  courses_per_chapter: 0,
  lessons_per_course: 0,
  exercises_per_course: 0,
  quizzes_per_course: 0,
  reviews_per_day: 0,
  minigames_per_day: 0,
  calia_messages_per_day: 0,
  ai_corrections_per_day: 0,
};

export const ADMIN_RULES: PlanRules = {
  courses_per_chapter: -1,
  lessons_per_course: -1,
  exercises_per_course: -1,
  quizzes_per_course: -1,
  difficulty_max: "difficile",
  exams: true,
  reviews_per_day: -1,
  minigames_per_day: -1,
  minigames_full_sheet: true,
  calia_messages_per_day: -1,
  calia_classe_turns_per_day: -1,
  ai_corrections_per_day: -1,
  max_children: -1,
  reports: true,
  priority_support: true,
};

export interface RuleField {
  key: RuleKey;
  group: "contenus" | "jeux" | "calia" | "famille";
  label: string;
  kind: "count" | "flag" | "difficulty";
}

/** Description des réglages, pour l'écran admin. */
export const RULE_FIELDS: RuleField[] = [
  { key: "courses_per_chapter", group: "contenus", label: "Cours ouverts par chapitre", kind: "count" },
  { key: "lessons_per_course", group: "contenus", label: "Leçons ouvertes par cours", kind: "count" },
  { key: "exercises_per_course", group: "contenus", label: "Exercices ouverts par cours", kind: "count" },
  { key: "quizzes_per_course", group: "contenus", label: "Quiz ouverts par cours", kind: "count" },
  { key: "difficulty_max", group: "contenus", label: "Difficulté maximale", kind: "difficulty" },
  { key: "exams", group: "jeux", label: "Sujets d'examen", kind: "flag" },
  { key: "reviews_per_day", group: "jeux", label: "Questions à revoir par jour", kind: "count" },
  { key: "minigames_per_day", group: "jeux", label: "Mini-jeux par jour", kind: "count" },
  { key: "minigames_full_sheet", group: "jeux", label: "Fiches de mini-jeux complètes", kind: "flag" },
  { key: "calia_messages_per_day", group: "calia", label: "Questions à Calia par jour", kind: "count" },
  { key: "calia_classe_turns_per_day", group: "calia", label: "Calia en classe : échanges par jour", kind: "count" },
  { key: "ai_corrections_per_day", group: "calia", label: "Corrections par l'IA par jour", kind: "count" },
  { key: "max_children", group: "famille", label: "Enfants", kind: "count" },
  { key: "reports", group: "famille", label: "Rapports détaillés", kind: "flag" },
  { key: "priority_support", group: "famille", label: "Support prioritaire", kind: "flag" },
];

function isValid(field: RuleField, value: unknown): boolean {
  if (field.kind === "flag") return typeof value === "boolean";
  if (field.kind === "difficulty") return (DIFFICULTY_LEVELS as readonly unknown[]).includes(value);
  return Number.isInteger(value) && (value as number) >= -1 && (value as number) <= 100_000 && !(field.key === "max_children" && value === 0);
}

/** Contrôle des règles saisies (route d'enregistrement). Seules les clés envoyées sont gardées. */
export function validateRules(input: unknown): { rules: Partial<PlanRules> } | { error: string } {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { error: "Règles illisibles." };
  const rules: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const field = RULE_FIELDS.find((f) => f.key === key);
    if (!field) return { error: `Règle inconnue : ${key}.` };
    if (!isValid(field, value)) return { error: `Valeur refusée pour « ${field.label} ».` };
    rules[key] = value;
  }
  return { rules: rules as Partial<PlanRules> };
}

export interface PlanLike {
  price?: number | string | null;
  features?: unknown;
}

export function planFeaturesOf(plan: PlanLike | null | undefined): Record<string, unknown> {
  let features = plan?.features;
  if (typeof features === "string") {
    try { features = JSON.parse(features); } catch { return {}; }
  }
  return features && typeof features === "object" ? (features as Record<string, unknown>) : {};
}

/** Formules payantes enregistrées avec les anciennes clés : elles gardent exactement leurs droits. */
function paidRules(f: Record<string, unknown>): PlanRules {
  const number = (v: unknown, missing: number) => (v === undefined || v === null || !Number.isFinite(Number(v)) ? missing : Number(v));
  return {
    ...ADMIN_RULES,
    difficulty_max: normalizeDifficulty(typeof f.access_level_exercises === "string" ? f.access_level_exercises : "facile"),
    minigames_per_day: number(f.minigames_daily_limit, 3),
    minigames_full_sheet: f.minigames_premium_content === true,
    calia_messages_per_day: f.ai_access === "unlimited" ? -1 : f.ai_access === "limited" ? number(f.ai_daily_limit, 0) : 0,
    calia_classe_turns_per_day: f.calia_classe ? -1 : 0,
    max_children: number(f.max_children, 1),
    reports: !!f.detailed_reports,
    priority_support: f.priority_support === true,
  };
}

/** Règles d'une formule (`null` = aucune). Les anciennes clés de la fiche gratuite sont ignorées : seul `rules` la règle. */
export function rulesFromPlan(plan: PlanLike | null | undefined): PlanRules {
  const features = planFeaturesOf(plan);
  const rules: Record<string, unknown> = { ...(plan && Number(plan.price) > 0 ? paidRules(features) : FREE_RULES) };
  const saved = (features.rules ?? {}) as Record<string, unknown>;
  for (const field of RULE_FIELDS) if (isValid(field, saved[field.key])) rules[field.key] = saved[field.key];
  return rules as unknown as PlanRules;
}
