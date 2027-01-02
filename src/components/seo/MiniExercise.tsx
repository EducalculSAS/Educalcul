"use client";

import CrossMark from "@/components/ui/CrossMark";
import GlassChoice from "@/components/ui/GlassChoice";
import CheckMark from "@/components/ui/CheckMark";
import { useState } from "react";

import { renderContentText } from "@/lib/katexLoader";
import GlassButton from "@/components/ui/GlassButton";
import SignupButton from "@/components/public/SignupButton";
import type { LevelExercise } from "@/lib/seo/levels";

/** Petit exercice public (une question, correction immédiate) : un avant-goût, sans compte. */
export default function MiniExercise({ exercise, signupsOpen = true }: { exercise: LevelExercise; signupsOpen?: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const correct = picked === exercise.answer;
  return (
    <div>
      <p className="text-base font-semibold text-gray-800 mb-4" dangerouslySetInnerHTML={{ __html: renderContentText(exercise.question) }} />
      <div className="grid grid-cols-2 gap-3" role="group" aria-label="Réponses possibles">
        {exercise.choices.map((c) => {
          const state = picked === null ? "idle" : c === exercise.answer ? "right" : c === picked ? "wrong" : "idle";
          return (
            <GlassChoice
              key={c}
              disabled={picked !== null}
              onClick={() => setPicked(c)} tone={state === "right" || state === "wrong" ? state : "idle"} shape="row" className="px-4 py-3 text-base font-bold !text-center">
              <span dangerouslySetInnerHTML={{ __html: renderContentText(c) }} />
            </GlassChoice>
          );
        })}
      </div>
      <div aria-live="polite">
        {picked !== null && (
          <div className={`mt-4 rounded-2xl p-4 border ${correct ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}>
            <p className={`font-bold flex items-center gap-2 ${correct ? "text-green-800" : "text-amber-800"}`}>
              {correct ? <CheckMark tone="success" className="w-5 h-5" /> : <CrossMark className="w-5 h-5" />}
              {correct ? "Bonne réponse" : <span>Pas tout à fait : la bonne réponse est <span dangerouslySetInnerHTML={{ __html: renderContentText(exercise.answer) }} />.</span>}
            </p>
            <p className="text-sm text-gray-700 mt-1" dangerouslySetInnerHTML={{ __html: renderContentText(exercise.explanation) }} />
            <div className="mt-3 flex flex-wrap gap-2">
              <GlassButton onClick={() => setPicked(null)} variant="outline" size="sm">Réessayer</GlassButton>
              <SignupButton open={signupsOpen} variant="navy" size="sm">Continuer avec 7 jours gratuits</SignupButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
