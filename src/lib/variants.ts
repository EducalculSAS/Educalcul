/**
 * Rattrapage sur la variante d'un exercice ou d'un quiz (mêmes questions, autres nombres, voir lib/variant). Le
 * lecteur la reçoit sous l'identifiant « 12~v » : sa copie et ses verdicts restent à part.
 */
import type { Block } from "@/components/admin/ExerciseBuilder";
import { blockMaxPoints } from "@/lib/exerciseScoring";

const SUFFIX = "~v";

export const variantId = (id: string | number) => `${id}${SUFFIX}`;

export function parseVariantId(value: unknown): { id: string; variant: boolean } {
  const text = String(value);
  return text.endsWith(SUFFIX) ? { id: text.slice(0, -SUFFIX.length), variant: true } : { id: text, variant: false };
}

/** Les essais qui comptent dans la limite de tentatives : un rattrapage sur la variante n'en consomme pas. */
export const countedAttempts = (history: unknown[] | null | undefined) => (history ?? []).filter((a) => !(a as { variant?: boolean })?.variant).length;

/** Une seule chance, après un raté : la correction de la variante est montrée, la refaire ne prouverait plus rien. */
export const canTryVariant = (row: { passed?: boolean | null; attempts_history?: unknown } | null | undefined) =>
  row?.passed === false && !(Array.isArray(row.attempts_history) && row.attempts_history.some((a) => (a as { variant?: boolean })?.variant));

/** Barème par question d'un contenu (pages d'un exercice, ou liste des questions d'un quiz). */
export function pointsByBlock(kind: "exercise" | "quiz", content: unknown): { points: Map<string, number>; max: number } {
  const list = Array.isArray(content) ? content : [];
  const blocks: Block[] = kind === "exercise" ? list.flatMap((p: { blocks?: Block[] }) => p?.blocks ?? []) : (list as Block[]);
  const points = new Map<string, number>();
  let max = 0;
  for (const b of blocks) {
    const value = kind === "exercise" ? blockMaxPoints(b) : b?.points || 1;
    max += value;
    if (b?.id !== undefined && b.id !== "") points.set(String(b.id), value);
  }
  return { points, max };
}
