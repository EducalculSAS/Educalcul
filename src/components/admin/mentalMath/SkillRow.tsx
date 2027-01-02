import type { ReactNode } from "react";
import GlassSwitch from "@/components/ui/GlassSwitch";
import { kindOf, skillLabel, type Skill } from "@/lib/mentalMath/kinds";

const FIELD = "w-24 rounded-xl border border-[rgba(197,161,72,0.35)] px-3 py-1.5 text-sm";

/** Une compétence d'une classe : nom, bornes, activation. Les bornes sont vérifiées à l'enregistrement. */
export default function SkillRow({ skill, onChange, menu }: { skill: Skill; onChange: (patch: Partial<Skill>) => void; menu: ReactNode }) {
  const { fixed, range } = kindOf(skill.kind);
  const name = skillLabel(skill);
  const bound = (key: "min" | "max", label: string) => (
    <label className="flex items-center gap-2 text-sm text-gray-500">
      {label}
      <input type="number" inputMode="numeric" min={range[0]} max={range[1]} value={skill[key]} onChange={(e) => onChange({ [key]: Number(e.target.value) })} aria-label={`${label} : ${name}`} className={FIELD} />
    </label>
  );
  return (
    <li className="py-3 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className={`font-semibold min-w-0 ${skill.enabled ? "text-[var(--greek-blue)]" : "text-gray-400"}`}>{name}</p>
        <div className="flex items-center gap-2 shrink-0">
          <GlassSwitch checked={skill.enabled} onChange={(enabled) => onChange({ enabled })} label={`Activer ${name}`} />
          {menu}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {!fixed && bound("min", "De")}
        {bound("max", fixed ? "Jusqu'à" : "à")}
      </div>
    </li>
  );
}
