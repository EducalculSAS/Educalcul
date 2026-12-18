/**
 * Modèles d'IA du site, réglés ici et nulle part ailleurs.
 *
 * - Génération (cours, exercices, quiz de l'admin) : Anthropic, Claude Haiku 5.5. Secours gratuits gpt-oss
 *   (Cerebras puis Groq) si la clé manque ou en cas de quota, puis le modèle de conversation.
 * - Conversation (Calia, assistant support, correction des réponses libres, lecture de photos) : Mistral,
 *   serveurs dans l'UE.
 *
 * Chaque réglage peut être changé sans toucher au code via la variable d'environnement indiquée (Vercel).
 * Ce fichier ne dépend d'aucun module de transport (pas d'import circulaire).
 */

type Env = Record<string, string | undefined>;

// ── Conversation : Mistral (endpoint régional UE, les données ne quittent pas l'UE/EEE) ──────────
const chat = {
  provider: "mistral",
  url: "https://api.eu.mistral.ai/v1/chat/completions",
  /** API de lecture de documents (OCR). */
  ocrUrl: "https://api.eu.mistral.ai/v1/ocr",
  /** Clé : MISTRAL_API_KEY. */
  apiKey: process.env.MISTRAL_API_KEY || "",
  /** Modèle principal : MISTRAL_MODEL. */
  model: process.env.MISTRAL_MODEL || "labs-leanstral-1-5-1",
  /**
   * Secours des échanges en direct sur un 429 persistant : MISTRAL_FALLBACK_MODEL. Désactivé par défaut (vide) :
   * à renseigner une fois le plan payant activé.
   */
  fallbackModel: process.env.MISTRAL_FALLBACK_MODEL || "",
  /**
   * Lecture des images (photos d'exercices) : MISTRAL_VISION_MODEL. Vide = le modèle principal. Un nom contenant
   * « ocr » passe par l'API de lecture de documents ; tout autre nom lit l'image en conversation.
   */
  visionModel: process.env.MISTRAL_VISION_MODEL || "",
} as const;

// ── Génération : Anthropic ───────────────────────────────────────────────────────────────────────
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export interface GenerationConfig {
  key: string;
  model: string;
  effort: Effort;
  advisorModel: string;
}

const generation = {
  provider: "anthropic",
  /** Modèle par défaut : ANTHROPIC_MODEL. Clé : ANTHROPIC_API_KEY. Effort : ANTHROPIC_EFFORT. Conseiller : ANTHROPIC_ADVISOR_MODEL. */
  defaultModel: "claude-haiku-5-5",
} as const;

const EFFORTS: readonly Effort[] = ["low", "medium", "high", "xhigh", "max"];

/** Réglage de la génération, ou null sans clé ANTHROPIC_API_KEY. */
export function generationConfig(env: Env = process.env): GenerationConfig | null {
  const key = env.ANTHROPIC_API_KEY?.trim();
  if (!key) return null;
  const effort = (env.ANTHROPIC_EFFORT?.trim() || "high") as Effort;
  return {
    key,
    model: env.ANTHROPIC_MODEL?.trim() || generation.defaultModel,
    effort: EFFORTS.includes(effort) ? effort : "high",
    advisorModel: env.ANTHROPIC_ADVISOR_MODEL?.trim() || "",
  };
}

// ── Secours gratuits de la génération (compatibles OpenAI), dans l'ordre d'essai ─────────────────
export interface BackupDef {
  id: string;
  url: string;
  keyEnv: string;
  modelEnv: string;
  /** Modèle par défaut. */
  model: string;
  /** Le fournisseur accepte response_format json_object. */
  jsonObject: boolean;
}

export interface BackupProvider {
  id: string;
  url: string;
  key: string;
  model: string;
  jsonObject: boolean;
}

const backups: readonly BackupDef[] = [
  { id: "cerebras", url: "https://api.cerebras.ai/v1/chat/completions", keyEnv: "CEREBRAS_API_KEY", modelEnv: "CEREBRAS_MODEL", model: "gpt-oss-120b", jsonObject: true },
  { id: "groq", url: "https://api.groq.com/openai/v1/chat/completions", keyEnv: "GROQ_API_KEY", modelEnv: "GROQ_MODEL", model: "openai/gpt-oss-120b", jsonObject: true },
  // NVIDIA NIM écarté (novembre 2026) : gpt-oss-120b retiré, autres modèles en délai dépassé ou introuvables.
];

/** Secours dont la clé est renseignée. */
export function configuredBackups(env: Env = process.env): BackupProvider[] {
  return backups.flatMap((c) => {
    const key = env[c.keyEnv]?.trim();
    if (!key) return [];
    return [{ id: c.id, url: c.url, key, model: env[c.modelEnv]?.trim() || c.model, jsonObject: c.jsonObject }];
  });
}

export const AI = { chat, generation, backups } as const;
