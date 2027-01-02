"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import GlassButton from "@/components/ui/GlassButton";
import CheckMark from "@/components/ui/CheckMark";
import AnswerPad from "./AnswerPad";
import Tex, { TexText } from "./Tex";
import type { Question } from "@/lib/mentalMath/base";
import type { PolyVerdict } from "@/lib/mentalMath/polynomial";

const RETRY: Partial<Record<PolyVerdict, string>> = {
  form: "C'est égal, mais pas sous la forme demandée.",
  unreadable: "Je n'arrive pas à lire cette écriture.",
};

/** Une question : saisie (clavier affiché ou physique), correction immédiate et explication après une erreur. */
export default function QuestionCard({ question, verdict, onSubmit, onNext }: {
  question: Question;
  verdict: PolyVerdict | null;
  onSubmit: (answer: string) => void;
  onNext: () => void;
}) {
  const [answer, setAnswer] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const done = verdict === "right" || verdict === "wrong";

  useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (done) onNext();
        else onSubmit(answer);
      }}
    >
      <div className="text-center">
        <p className="text-sm text-gray-500">{question.ask}</p>
        <p className="text-3xl sm:text-4xl font-bold text-[var(--greek-blue)] break-words"><Tex>{question.prompt}</Tex></p>
      </div>
      <input
        ref={input}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        readOnly={done}
        inputMode="none"
        autoComplete="off"
        spellCheck={false}
        aria-label="Ta réponse"
        placeholder="Ta réponse"
        className="block w-full max-w-xs mx-auto rounded-xl px-4 py-3 text-center text-2xl font-bold [font-family:KaTeX_Main,serif]"
      />
      <div aria-live="polite" className="min-h-[3rem] text-center text-sm">
        {verdict === "right" && <p className="font-bold text-green-600 flex items-center justify-center gap-2"><CheckMark className="w-5 h-5" /> Bonne réponse</p>}
        {verdict === "wrong" && (
          <>
            <p className="font-bold text-red-600">Réponse attendue : <Tex>{question.solution}</Tex></p>
            <p className="text-gray-600 mt-1"><TexText>{question.explanation}</TexText></p>
          </>
        )}
        {verdict && RETRY[verdict] && <p className="font-semibold text-[var(--greek-bronze)]">{RETRY[verdict]}</p>}
      </div>
      {!done && <AnswerPad algebra={question.kind !== "number"} disabled={done} onKey={(k) => setAnswer((a) => a + k)} onErase={() => setAnswer((a) => a.slice(0, a.endsWith("x²") ? -2 : -1))} />}
      <div className="flex justify-center">
        <GlassButton type="submit" variant="navy">
          {done ? <>Question suivante <ArrowRight className="w-4 h-4" /></> : "Valider"}
        </GlassButton>
      </div>
    </form>
  );
}
