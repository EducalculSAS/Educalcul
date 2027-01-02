"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import GlassMenu from "@/components/ui/GlassMenu";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import SkillRow from "./SkillRow";
import { SCHOOL_LEVELS, getCatalogLevelLabel } from "@/lib/constants";
import { KIND_IDS, skillLabel, type KindId, type Skill } from "@/lib/mentalMath/kinds";
import { defaultSkills, newSkill, SHORT_LEVELS } from "@/lib/mentalMath/progression";
import { SKILLS_MAX, type MentalMathSettings } from "@/lib/mentalMath/settings";

/** Classe par classe : compétences activées, bornes, ordre, ajout et retour aux valeurs d'origine. */
export default function LevelSettings({ levels, onChange }: { levels: MentalMathSettings["levels"]; onChange: (levels: MentalMathSettings["levels"]) => void }) {
  const [level, setLevel] = useState<string>(SCHOOL_LEVELS[0].value);
  const skills = levels[level];
  const set = (next: Skill[]) => onChange({ ...levels, [level]: next });
  const add = (kind: KindId) => {
    let n = 1;
    while (skills.some((s) => s.id === `${kind}-${n}`)) n++;
    set([...skills, newSkill(kind, `${kind}-${n}`)]);
  };
  const move = (i: number, by: number) => {
    const next = [...skills];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    set(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <GlassSegmentedControl
          size="sm"
          className="min-w-0 flex-1"
          options={SCHOOL_LEVELS.map((l) => ({ id: l.value, label: SHORT_LEVELS[l.value] }))}
          value={level}
          onChange={setLevel}
        />
        <GlassMenu
          label={`Actions de la classe ${getCatalogLevelLabel(level)}`}
          items={[{ label: "Classe par défaut", icon: RotateCcw, onSelect: () => set(defaultSkills(level)) }]}
        />
      </div>

      {skills.length === 0 && <p className="text-sm text-gray-500">Aucune compétence pour cette classe : elle n&apos;apparaît pas sur le site.</p>}
      <ul className="divide-y divide-[rgba(197,161,72,0.2)]">
        {skills.map((skill, i) => (
          <SkillRow
            key={`${level}:${skill.id}`}
            skill={skill}
            onChange={(patch) => set(skills.map((s, j) => (j === i ? { ...s, ...patch } : s)))}
            menu={
              <GlassMenu
                label={`Actions de ${skillLabel(skill)}`}
                items={[
                  { label: "Monter", icon: ArrowUp, disabled: i === 0, keepOpen: true, onSelect: () => move(i, -1) },
                  { label: "Descendre", icon: ArrowDown, disabled: i === skills.length - 1, keepOpen: true, onSelect: () => move(i, 1) },
                  { label: "Retirer", icon: Trash2, danger: true, onSelect: () => set(skills.filter((s) => s.id !== skill.id)) },
                ]}
              />
            }
          />
        ))}
      </ul>

      {skills.length < SKILLS_MAX && (
        <GlassMenu
          wide
          side="top"
          label="Ajouter une compétence"
          button={{ icon: Plus, text: "Ajouter une compétence", variant: "outline" }}
          items={KIND_IDS.map((kind) => ({ label: skillLabel(newSkill(kind, kind)), icon: Plus, onSelect: () => add(kind) }))}
        />
      )}
    </div>
  );
}
