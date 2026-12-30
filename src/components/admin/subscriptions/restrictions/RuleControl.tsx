"use client";

import GlassChoice from "@/components/ui/GlassChoice";
import GlassSwitch from "@/components/ui/GlassSwitch";
import { DIFFICULTY_LABELS, DIFFICULTY_LEVELS } from "@/lib/difficultyLevels";
import type { PlanRules, RuleField } from "@/lib/access/rules";

type Value = PlanRules[keyof PlanRules];

/** Le réglage d'une règle : interrupteur, paliers de difficulté, ou nombre avec « Aucun » et « Illimité ». */
export default function RuleControl({ field, value, onChange }: { field: RuleField; value: Value; onChange: (v: Value) => void }) {
  if (field.kind === "flag") return <GlassSwitch checked={value as boolean} onChange={onChange} label={field.label} />;

  if (field.kind === "difficulty") {
    return (
      <div className="flex flex-wrap gap-2" data-glass-alone="">
        {DIFFICULTY_LEVELS.map((d) => <GlassChoice key={d} tone={value === d ? "on" : "idle"} onClick={() => onChange(d)} className="px-3 py-1.5 text-xs">{DIFFICULTY_LABELS[d]}</GlassChoice>)}
      </div>
    );
  }

  const n = value as number;
  const min = field.key === "max_children" ? 1 : 0;
  return (
    <div className="flex items-center gap-2" data-glass-alone="">
      {min === 0 && <GlassChoice tone={n === 0 ? "on" : "idle"} onClick={() => onChange(0)} className="px-3 py-1.5 text-xs">Aucun</GlassChoice>}
      <input
        type="number" min={min} max={100000} inputMode="numeric" aria-label={field.label}
        value={n > 0 ? n : ""} placeholder="n"
        onChange={(e) => {
          const next = Math.floor(Number(e.target.value));
          if (e.target.value !== "" && next >= min && next <= 100000) onChange(next);
        }}
        className="w-20 px-3 py-1.5 rounded-xl border border-[rgba(197,161,72,0.25)] bg-white text-sm text-center"
      />
      <GlassChoice tone={n === -1 ? "on" : "idle"} onClick={() => onChange(-1)} className="px-3 py-1.5 text-xs">Illimité</GlassChoice>
    </div>
  );
}
