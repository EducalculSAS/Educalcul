"use client";

import Emblem3D from "@/components/Emblem3D";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import GlassSwitch from "@/components/ui/GlassSwitch";
import { isCodeQuestion } from "@/lib/codeEditing";
import { CODE_LANGUAGES, guessLanguage, type CodeLanguage } from "@/lib/codeLanguages";
import type { Exercise } from "./CourseBuilder";

/** « Mode code » d'un mini-exercice : l'élève a l'éditeur de code au lieu du clavier et du dessin, dans le langage choisi. */
export default function CodeModeSwitch({ exercise, onChange }: { exercise: Exercise; onChange: (patch: Pick<Exercise, "code" | "language">) => void }) {
  const on = exercise.code ?? isCodeQuestion(exercise.question, exercise.answer);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-gray-500">
          Mode code{exercise.code === undefined ? " (détecté automatiquement)" : ""}
        </span>
        <GlassSwitch checked={on} onChange={(code) => onChange({ code })} label="Mode code" />
      </div>
      {on && (
        <div className="overflow-x-auto py-1">
          <GlassSegmentedControl
            size="sm"
            options={CODE_LANGUAGES.map((l) => ({
              id: l.id,
              label: (
                <span className="flex flex-col sm:flex-row items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs">
                  <Emblem3D kind={l.emblem} size={20} float={false} /> {l.label}
                </span>
              ),
            }))}
            value={exercise.language ?? guessLanguage(exercise.question, exercise.answer)}
            onChange={(language) => onChange({ language: language as CodeLanguage })}
          />
        </div>
      )}
    </div>
  );
}
