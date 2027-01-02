"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import CheckMark from "@/components/ui/CheckMark";
import GlassButton from "@/components/ui/GlassButton";
import GlassChoice from "@/components/ui/GlassChoice";
import Tex, { TexText } from "@/components/mentalMath/Tex";
import { flashRound } from "@/lib/mentalMath/flash";

/** Une question à quatre réponses, jouable sans quitter l'accueil. */
export default function FlashQuiz() {
  // La première question est la même au serveur et au navigateur, les suivantes sont tirées au hasard.
  const [{ question, choices, turn }, setRound] = useState(() => ({ ...flashRound(0, () => 0.55), turn: 0 }));
  const [picked, setPicked] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const answer = (value: number) => {
    setPicked(value);
    setStreak((s) => (value === question.value ? s + 1 : 0));
  };
  const next = () => {
    setRound({ ...flashRound(turn + 1), turn: turn + 1 });
    setPicked(null);
  };

  return (
    <div className="rounded-3xl p-5 sm:p-8 text-center bg-white" style={{ border: "1px solid var(--greek-border)" }}>
      <p className="text-sm font-semibold" style={{ color: "var(--greek-gold-text)" }}>Série : {streak}</p>
      <p className="my-5 text-4xl sm:text-5xl" style={{ color: "var(--greek-blue)" }}>
        <Tex>{question.prompt.includes("?") ? question.prompt : `${question.prompt} = {?}`}</Tex>
      </p>
      <div className="grid grid-cols-2 gap-3" data-glass-alone>
        {choices.map((c) => (
          <GlassChoice
            key={`${turn}:${c}`}
            aria-label={String(c)}
            shape="key"
            disabled={picked !== null}
            tone={picked === null ? "idle" : c === question.value ? "right" : c === picked ? "wrong" : "dim"}
            onClick={() => answer(c)}
            className="min-h-[56px] text-xl"
          >
            <Tex>{String(c).replace("-", "−")}</Tex>
          </GlassChoice>
        ))}
      </div>
      <div aria-live="polite" className="mt-4 min-h-[5.5rem] flex flex-col items-center justify-center gap-3">
        {picked !== null && (
          <>
            {picked === question.value
              ? <p className="font-bold text-green-600 flex items-center gap-2"><CheckMark className="w-5 h-5" /> Bravo</p>
              : <p className="text-sm text-gray-600"><TexText>{question.explanation}</TexText></p>}
            <GlassButton onClick={next} variant="gold" size="sm">Question suivante <ArrowRight className="w-4 h-4" /></GlassButton>
          </>
        )}
      </div>
    </div>
  );
}
