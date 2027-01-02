"use client";

import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import GlassChoice from "@/components/ui/GlassChoice";
import GlassButton from "@/components/ui/GlassButton";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import QuestionCard from "./QuestionCard";
import { useSession } from "./useSession";
import { DIFFICULTIES, type Difficulty } from "@/lib/mentalMath/questions";
import { THEMES, type ThemeId } from "@/lib/mentalMath/themes";

/** L'entraînement : thème, niveau, libre ou chrono. `recommended` : les thèmes de la classe de l'élève, montrés d'abord. */
export default function Trainer({ themes, recommended = [] }: { themes: ThemeId[]; recommended?: ThemeId[] }) {
  const mine = themes.filter((t) => recommended.includes(t));
  const others = themes.filter((t) => !recommended.includes(t));
  const [theme, setTheme] = useState<ThemeId>(mine[0] ?? themes[0]);
  const [difficulty, setDifficulty] = useState<Difficulty>(1);
  const [mode, setMode] = useState("libre");
  const chrono = mode === "chrono";
  const session = useSession(theme, difficulty, chrono);

  if (!themes.length) return <p className="text-center text-sm text-gray-500">L&apos;entraînement revient bientôt.</p>;

  const chips = (title: string | null, list: ThemeId[]) => list.length > 0 && (
    <div>
      {title && <p className="text-sm text-gray-500 mb-2">{title}</p>}
      <div className="flex flex-wrap gap-2">
        {list.map((id) => (
          <GlassChoice key={id} tone={theme === id ? "on" : "idle"} aria-pressed={theme === id} onClick={() => { setTheme(id); session.reset(); }} className="px-4 py-2 text-sm font-semibold">
            {THEMES[id].label}
          </GlassChoice>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {mine.length > 0 ? <>{chips("Pour ta classe", mine)}{chips("Les autres thèmes", others)}</> : chips(null, others)}
        <div className="flex flex-wrap gap-3">
          <GlassSegmentedControl
            size="sm"
            options={DIFFICULTIES.map((d) => ({ id: String(d.id), label: d.label }))}
            value={String(difficulty)}
            onChange={(id) => { setDifficulty(Number(id) as Difficulty); session.reset(); }}
          />
          <GlassSegmentedControl
            size="sm"
            options={[{ id: "libre", label: "Libre" }, { id: "chrono", label: "Chrono 1 min" }]}
            value={mode}
            onChange={(id) => { setMode(id); session.reset(); }}
          />
        </div>
      </div>

      <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)] max-w-xl mx-auto">
        <dl className="grid grid-cols-3 gap-2 text-center mb-5">
          {[
            { label: "Score", value: `${session.score} / ${session.total}` },
            chrono ? { label: "Temps", value: `${session.timeLeft} s` } : { label: "Série", value: session.streak },
            { label: chrono ? "Record" : "Meilleure série", value: session.best },
          ].map((s) => (
            <div key={s.label}>
              <dt className="text-xs text-gray-500 font-semibold">{s.label}</dt>
              <dd className="text-xl font-bold text-[var(--greek-blue)] tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>

        {session.question && !session.over ? (
          <QuestionCard key={session.round} question={session.question} verdict={session.verdict} onSubmit={session.submit} onNext={session.next} />
        ) : (
          <div className="text-center space-y-3">
            {session.over && <p className="text-lg font-bold text-[var(--greek-blue)]">Temps écoulé : {session.score} bonne{session.score > 1 ? "s" : ""} réponse{session.score > 1 ? "s" : ""}.</p>}
            <p className="text-sm text-gray-500">{THEMES[theme].description} Par exemple : {THEMES[theme].example}.</p>
            <GlassButton onClick={session.start} variant="navy">
              {session.over ? <><RotateCcw className="w-4 h-4" /> Rejouer</> : <><Play className="w-4 h-4" /> Commencer</>}
            </GlassButton>
          </div>
        )}
      </div>
    </div>
  );
}
