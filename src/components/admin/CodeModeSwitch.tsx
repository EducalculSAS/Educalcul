"use client";

import GlassSwitch from "@/components/ui/GlassSwitch";
import { isCodeQuestion } from "@/lib/codeEditing";
import type { Exercise } from "./CourseBuilder";

/** « Mode code » d'un mini-exercice : l'élève a l'éditeur de code au lieu du clavier et du dessin. */
export default function CodeModeSwitch({ exercise, onChange }: { exercise: Exercise; onChange: (code: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm text-gray-500">
        Mode code{exercise.code === undefined ? " (détecté automatiquement)" : ""}
      </span>
      <GlassSwitch checked={exercise.code ?? isCodeQuestion(exercise.question, exercise.answer)} onChange={onChange} label="Mode code" />
    </div>
  );
}
