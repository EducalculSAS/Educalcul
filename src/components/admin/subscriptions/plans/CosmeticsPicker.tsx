"use client";

import GlassCheckbox from "@/components/ui/GlassCheckbox";
import { BORDER_STYLES, NAME_COLORS } from "@/lib/badgeStyles";
import type { PlanForm } from "./planForm";

const toggle = (list: string[], key: string, on: boolean) => (on ? [...list, key] : list.filter((k) => k !== key));

export default function CosmeticsPicker({ form, set }: { form: PlanForm; set: (patch: Partial<PlanForm>) => void }) {
  return (
    <div className="border-t border-[rgba(197,161,72,0.25)] pt-4">
      <h3 className="text-sm font-bold text-gray-700">Cosmétiques débloqués</h3>
      <p className="text-xs text-gray-400 mb-3">Proposés à l&apos;enfant dans Trophées, Personnalisation, tant que la formule dure.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500">Contours d&apos;avatar</p>
          {Object.entries(BORDER_STYLES).filter(([, v]) => v.source === "subscription").map(([key, val]) => (
            <label key={key} className="flex items-center gap-3 cursor-pointer">
              <GlassCheckbox checked={form.borders.includes(key)} onChange={(e) => set({ borders: toggle(form.borders, key, e.target.checked) })} />
              <span className={`w-4 h-4 rounded-full border-2 ${val.preview}`} />
              <span className="text-sm font-medium text-gray-700">{val.label}</span>
            </label>
          ))}
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500">Couleurs de nom</p>
          {Object.entries(NAME_COLORS).filter(([, v]) => v.source === "subscription").map(([key, val]) => (
            <label key={key} className="flex items-center gap-3 cursor-pointer">
              <GlassCheckbox checked={form.colors.includes(key)} onChange={(e) => set({ colors: toggle(form.colors, key, e.target.checked) })} />
              <span className={`text-sm font-bold ${val.cls}`}>{val.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
