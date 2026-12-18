/**
 * Mécanique commune aux générations d'exercices et de quiz (lots, cadence, plan d'angles,
 * suivi des erreurs, journaux). Les prompts, schémas et règles propres à chaque type
 * restent dans exerciseGeneration.ts et quizGeneration.ts.
 */
import {
  createGenerationTracker,
  createLlmStartGate,
  DEFAULT_LLM_MIN_START_INTERVAL_MS,
  GenerationCancelledError,
  type GenerateStructured,
} from "@/lib/ai/runtime";
import { topicAnglesSchema } from "@/lib/ai/schemas";

/** Nombre de questions rédigées par appel (une « partie »). */
const BATCH_SIZE = 2;

type GenerationTracker = ReturnType<typeof createGenerationTracker>;

/** Borne un nombre demandé entre min et max (entier), ou renvoie `fallback` s'il est invalide. */
export function clampCount(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed)
    ? Math.min(max, Math.max(min, Math.trunc(parsed)))
    : fallback;
}

/** Découpe `total` questions en lots de BATCH_SIZE (ex. 5 -> [2, 2, 1]). */
export function buildBatches(total: number): number[] {
  const batches: number[] = [];
  let remaining = total;
  while (remaining > 0) {
    const size = Math.min(BATCH_SIZE, remaining);
    batches.push(size);
    remaining -= size;
  }
  return batches;
}

/** Indice de la première question de chaque lot (pour répartir les angles). */
export function batchOffsets(batches: number[]): number[] {
  const offsets: number[] = [];
  let offset = 0;
  for (const count of batches) {
    offsets.push(offset);
    offset += count;
  }
  return offsets;
}

/** Appel IA espacé (MISTRAL_MIN_REQUEST_INTERVAL_MS) et interrompu si l'admin annule la génération. */
export function createGenerationGate(tracker: GenerationTracker) {
  const configuredInterval = Number(process.env.MISTRAL_MIN_REQUEST_INTERVAL_MS);
  const minInterval =
    Number.isFinite(configuredInterval) && configuredInterval >= 0
      ? configuredInterval
      : DEFAULT_LLM_MIN_START_INTERVAL_MS;
  return createLlmStartGate(minInterval, () => tracker.isCancelRequested());
}

/** Demande à l'IA `total` sous-thèmes distincts ; en cas d'échec, renvoie une liste vide (l'IA choisira seule). */
export async function planAngles(
  generate: GenerateStructured,
  total: number,
  userPrompt: string,
  systemPrompt: string,
): Promise<string[]> {
  if (total <= 1) return [];
  try {
    const plan = (await generate(
      userPrompt,
      systemPrompt,
      topicAnglesSchema(total),
      0.3,
      2_500,
      false,
    )) as { angles?: unknown[] };
    return Array.isArray(plan.angles)
      ? plan.angles
          .filter((angle): angle is string => typeof angle === "string" && angle.trim().length > 0)
          .map((angle) => angle.trim())
          .slice(0, total)
      : [];
  } catch {
    return [];
  }
}

/** Liste numérotée des angles attribués à un lot. */
export function formatAssignedAngles(angles: string[]): string {
  return angles.length > 0
    ? angles.map((angle, index) => `${index + 1}. ${angle}`).join("\n")
    : "Choisis des angles distincts et pertinents.";
}

/** Journalise les corrections du contrôle qualité d'une partie (rien si aucune). */
export function logQualityGuardReport(
  tag: string,
  part: number,
  report: { semanticPatches: number; mathTextRepairs: number; removedCurveFigures: number },
): void {
  if (report.semanticPatches > 0 || report.mathTextRepairs > 0 || report.removedCurveFigures > 0) {
    console.info(
      `[${tag}] Partie ${part}: ${report.semanticPatches} correction(s) mathématique(s), ${report.mathTextRepairs} restructuration(s) LaTeX, ${report.removedCurveFigures} figure(s) de courbe supprimée(s).`,
    );
  }
}

/** Journalise la réparation des formules invalides d'une partie (rien si aucune). */
export function logMathRepairReport(
  tag: string,
  part: number,
  report: { invalidBefore: number; repairedByModel: number; fallbackCount: number },
): void {
  if (report.invalidBefore > 0) {
    console.info(
      `[${tag}] Partie ${part}: ${report.invalidBefore} formule(s) invalides, ${report.repairedByModel} corrigée(s), ${report.fallbackCount} repli(s).`,
    );
  }
}

/** Fin en erreur d'une génération : annulation propre, sinon message d'erreur dans le suivi. */
export async function failGeneration(
  tracker: GenerationTracker,
  error: unknown,
  logMessage: string,
): Promise<void> {
  if (error instanceof GenerationCancelledError) {
    await tracker.setStatus("cancelled");
    return;
  }
  console.error(logMessage, error);
  await tracker.setStatus("error", {
    error: error instanceof Error ? error.message : "Erreur de génération",
  });
}
