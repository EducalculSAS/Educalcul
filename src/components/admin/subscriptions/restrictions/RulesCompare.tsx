"use client";

import Emblem3D from "@/components/Emblem3D";
import { ruleValueText } from "@/lib/access/describe";
import { RULE_FIELDS, type PlanRules } from "@/lib/access/rules";
import { CARD, SECTION_TITLE } from "../shared";

/** Toutes les formules côte à côte ; une ligne surlignée = les formules diffèrent. */
export default function RulesCompare({ columns }: { columns: { key: string; name: string; rules: PlanRules }[] }) {
  return (
    <section className={CARD}>
      <h2 className={SECTION_TITLE}><Emblem3D kind="stairs" size={28} float={false} />Comparaison</h2>
      <p className="text-sm text-gray-500 mt-1">Les lignes surlignées diffèrent d&apos;une formule à l&apos;autre.</p>
      <div className="mt-3 overflow-x-auto overflow-y-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left py-2 pr-3 text-xs font-semibold text-gray-500">Règle</th>
              {columns.map((c) => <th key={c.key} className="py-2 px-3 text-center text-[var(--greek-blue)] font-bold whitespace-nowrap">{c.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {RULE_FIELDS.map((f) => {
              const differs = new Set(columns.map((c) => c.rules[f.key])).size > 1;
              return (
                <tr key={f.key} className={`border-t border-[rgba(197,161,72,0.2)] ${differs ? "bg-amber-50" : ""}`}>
                  <th scope="row" className="text-left font-medium text-gray-700 py-2 pr-3 min-w-36">{f.label}</th>
                  {columns.map((c) => <td key={c.key} className="py-2 px-3 text-center text-gray-800 whitespace-nowrap">{ruleValueText(f, c.rules[f.key])}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
