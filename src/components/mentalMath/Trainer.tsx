"use client";

import { useState } from "react";
import { ListChecks, Play, RotateCcw, type LucideIcon } from "lucide-react";
import { CheckMarkIcon } from "@/components/ui/CheckMark";
import GlassButton from "@/components/ui/GlassButton";
import GlassMenu from "@/components/ui/GlassMenu";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import QuestionCard from "./QuestionCard";
import { TexText } from "./Tex";
import { useSession } from "./useSession";
import { DIFFICULTIES, skillLabel, type Difficulty } from "@/lib/mentalMath/kinds";
import { SHORT_LEVELS } from "@/lib/mentalMath/progression";
import type { LevelSkills } from "@/lib/mentalMath/settings";

/** La place de la coche, vide : les libellés restent alignés. */
const NoMark = (() => <span aria-hidden="true" className="w-[17px] shrink-0" />) as unknown as LucideIcon;

/** L'entraînement : classe, compétence, difficulté, libre ou chrono. `start` : la classe montrée en arrivant. */
export default function Trainer({ levels, start }: { levels: LevelSkills[]; start: string }) {
  const [level, setLevel] = useState(start);
  const [skillId, setSkillId] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>(1);
  const [mode, setMode] = useState("libre");
  const chrono = mode === "chrono";
  const skills = levels.find((l) => l.level === level)?.skills ?? [];
  const skill = skills.find((s) => s.id === skillId) ?? skills[0];

  if (!skill) return <p className="text-center text-sm text-gray-500">L&apos;entraînement revient bientôt.</p>;
  // La clé repart de zéro à chaque changement de réglage.
  return (
    <div className="space-y-6">
      <div className="space-y-3 flex flex-col items-center">
        <GlassSegmentedControl
          size="sm"
          className="max-w-full"
          options={levels.map((l) => ({ id: l.level, label: SHORT_LEVELS[l.level] }))}
          value={level}
          onChange={(id) => { setLevel(id); setSkillId(""); }}
        />
        <GlassMenu
          wide
          label="Choisir la compétence"
          button={{ icon: ListChecks, text: "Compétence", variant: "outline" }}
          items={skills.map((s) => ({ label: skillLabel(s), icon: s.id === skill.id ? CheckMarkIcon : NoMark, onSelect: () => setSkillId(s.id) }))}
        />
        <p className="text-center font-bold text-[var(--greek-blue)]"><TexText>{skillLabel(skill)}</TexText></p>
        <div className="flex flex-wrap justify-center gap-3 max-w-full">
          <GlassSegmentedControl
            size="sm"
            options={DIFFICULTIES.map((d) => ({ id: String(d.id), label: d.label }))}
            value={String(difficulty)}
            onChange={(id) => setDifficulty(Number(id) as Difficulty)}
          />
          <GlassSegmentedControl size="sm" options={[{ id: "libre", label: "Libre" }, { id: "chrono", label: "Chrono 1 min" }]} value={mode} onChange={setMode} />
        </div>
      </div>
      <Series key={`${level}:${skill.id}:${difficulty}:${mode}`} level={level} skill={skill} difficulty={difficulty} chrono={chrono} />
    </div>
  );
}

function Series({ level, skill, difficulty, chrono }: { level: string; skill: LevelSkills["skills"][number]; difficulty: Difficulty; chrono: boolean }) {
  const session = useSession(skill, level, difficulty, chrono);
  return (
    <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)] max-w-xl mx-auto">
      <dl className="grid grid-cols-3 gap-2 text-center mb-5">
        {[
          { label: "Score", value: `${session.score} / ${session.total}` },
          chrono ? { label: "Temps", value: `${session.timeLeft} s` } : { label: "Série", value: session.streak },
          { label: chrono ? "Record" : "Meilleure série", value: session.best },
        ].map((s) => (
          <div key={s.label}>
            <dt className="text-xs text-gray-500 font-semibold">{s.label}</dt>
            <dd className="text-xl font-bold text-[var(--greek-blue)] [font-family:KaTeX_Main,serif]">{s.value}</dd>
          </div>
        ))}
      </dl>

      {session.question && !session.over ? (
        <QuestionCard key={session.round} question={session.question} verdict={session.verdict} onSubmit={session.submit} onNext={session.next} />
      ) : (
        <div className="text-center space-y-3">
          {session.over && <p className="text-lg font-bold text-[var(--greek-blue)]">Temps écoulé : {session.score} bonne{session.score > 1 ? "s" : ""} réponse{session.score > 1 ? "s" : ""}.</p>}
          <GlassButton onClick={session.start} variant="navy">
            {session.over ? <><RotateCcw className="w-4 h-4" /> Rejouer</> : <><Play className="w-4 h-4" /> Commencer</>}
          </GlassButton>
        </div>
      )}
    </div>
  );
}
