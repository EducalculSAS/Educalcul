"use client";

import GlassChoice from "@/components/ui/GlassChoice";
import GlassSwitch from "@/components/ui/GlassSwitch";
import { SCHOOL_LEVELS, getCatalogLevelLabel } from "@/lib/constants";
import { THEMES, THEME_IDS } from "@/lib/mentalMath/themes";
import type { MentalMathSettings } from "@/lib/mentalMath/settings";

/** Pour chaque thème : activé ou coupé, et les classes à qui il est proposé d'abord. */
export default function ThemeSettings({ themes, onChange }: { themes: MentalMathSettings["themes"]; onChange: (themes: MentalMathSettings["themes"]) => void }) {
  return (
    <ul className="divide-y divide-[rgba(197,161,72,0.2)]">
      {THEME_IDS.map((id) => {
        const t = themes[id];
        const set = (patch: Partial<typeof t>) => onChange({ ...themes, [id]: { ...t, ...patch } });
        return (
          <li key={id} className="py-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-bold text-[var(--greek-blue)]">{THEMES[id].label}</p>
                <p className="text-sm text-gray-500">{THEMES[id].description}</p>
              </div>
              <GlassSwitch checked={t.enabled} onChange={(enabled) => set({ enabled })} label={`Activer ${THEMES[id].label}`} />
            </div>
            {t.enabled && (
              <div className="flex flex-wrap gap-1.5">
                {SCHOOL_LEVELS.map((level) => {
                  const on = t.levels.includes(level.value);
                  return (
                    <GlassChoice
                      key={level.value}
                      lite
                      tone={on ? "on" : "idle"}
                      aria-pressed={on}
                      onClick={() => set({ levels: on ? t.levels.filter((l) => l !== level.value) : [...t.levels, level.value] })}
                      className="px-2.5 py-1 text-xs font-semibold"
                    >
                      {getCatalogLevelLabel(level.value)}
                    </GlassChoice>
                  );
                })}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
