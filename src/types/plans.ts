import type { DifficultyLevel } from "@/lib/difficultyLevels";
import type { PlanRules } from "@/lib/access/rules";

/** Contenu de la colonne `features` d'un plan d'abonnement (JSON, parfois reçu sous forme de texte). */
export type PlanFeatureValues = {
  /** Droits réglés (voir lib/access/rules.ts) ; les clés ci-dessous sont les anciennes, encore lues pour les formules payantes. */
  rules?: Partial<PlanRules>;
  ai_access?: "none" | "limited" | "unlimited";
  ai_daily_limit?: number;
  max_children?: number;
  detailed_reports?: boolean;
  access_level_exercises?: DifficultyLevel;
  minigames_daily_limit?: number;
  minigames_premium_content?: boolean;
  calia_classe?: boolean;
  priority_support?: boolean;
  custom_avatars?: boolean;
  popular?: boolean;
  cosmetic_borders?: string[];
  cosmetic_colors?: string[];
};

/** Lit `features` quelle que soit sa forme (objet, texte JSON ou vide). */
export function parsePlanFeatures(raw: unknown): PlanFeatureValues {
  if (typeof raw === "string") {
    try { return JSON.parse(raw) as PlanFeatureValues; } catch { return {}; }
  }
  return raw && typeof raw === "object" ? (raw as PlanFeatureValues) : {};
}
