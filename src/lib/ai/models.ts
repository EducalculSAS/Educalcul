/**
 * Modèles d'IA du site, réglés ici et nulle part ailleurs.
 *
 * Conversation (Calia, assistant support, correction des réponses libres, mini-jeux, scanner) : Mistral, serveurs dans l'UE.
 * Admin, « Exercice depuis une photo » (aucune donnée d'élève) : Anthropic.
 *
 * Chaque réglage peut être changé sans toucher au code via la variable d'environnement indiquée (Vercel).
 * Ce fichier ne dépend d'aucun module de transport (pas d'import circulaire).
 */

// ── Conversation : Mistral (endpoint régional UE, les données ne quittent pas l'UE/EEE) ──────────
const chat = {
  provider: "mistral",
  url: "https://api.eu.mistral.ai/v1/chat/completions",
  /** Clé : MISTRAL_API_KEY. */
  apiKey: process.env.MISTRAL_API_KEY || "",
  /** Modèle principal : MISTRAL_MODEL. */
  model: process.env.MISTRAL_MODEL || "labs-leanstral-1-5-1",
  /**
   * Secours des échanges en direct sur un 429 persistant : MISTRAL_FALLBACK_MODEL. Désactivé par défaut (vide) :
   * à renseigner une fois le plan payant activé.
   */
  fallbackModel: process.env.MISTRAL_FALLBACK_MODEL || "",
} as const;

// ── Admin, « Exercice depuis une photo » : Anthropic ──────────
const photo = {
  /** Clé : ANTHROPIC_API_KEY. */
  apiKey: process.env.ANTHROPIC_API_KEY || "",
  /** Modèle : ANTHROPIC_PHOTO_MODEL. */
  model: process.env.ANTHROPIC_PHOTO_MODEL || "claude-haiku-5-5",
} as const;

export const AI = { chat, photo } as const;
