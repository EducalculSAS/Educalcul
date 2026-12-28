import { createContext } from "react";

/** Réglage « Sujet d'examen » : fourni par la page des exercices, affiché par l'éditeur de contenu (absent ailleurs). */
export const ExamSubjectContext = createContext<{ checked: boolean; onChange: (checked: boolean) => void } | null>(null);
