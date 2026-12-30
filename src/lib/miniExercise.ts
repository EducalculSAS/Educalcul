export interface MiniExercise { question: string; answer?: unknown; explanation?: unknown }

/** Le mini-exercice d'un cours qui porte cet énoncé (leçon ou bloc), ou null. */
export function findMiniExercise(content: unknown, question: string): MiniExercise | null {
  if (!content || typeof content !== "object") return null;
  const node = content as Record<string, unknown>;
  if (node.question === question) return node as unknown as MiniExercise;
  for (const child of Object.values(node)) {
    const found = findMiniExercise(child, question);
    if (found) return found;
  }
  return null;
}
