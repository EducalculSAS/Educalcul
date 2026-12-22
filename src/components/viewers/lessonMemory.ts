import { createContext } from "react";

/**
 * Ce que l'élève a fait dans les leçons (mini-exercices, checklist, étapes révélées), pour le retrouver en revenant sur
 * une leçon, après un rechargement ou sur un autre appareil. Enregistré avec la progression du cours.
 */
export interface LessonMemory {
  read<T>(key: string): T | undefined;
  write(key: string, value: unknown): void;
}

export const LessonMemoryContext = createContext<LessonMemory | null>(null);
