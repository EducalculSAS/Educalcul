"use client";

import Emblem3D from "@/components/Emblem3D";
import { RULE_FIELDS, type PlanRules } from "@/lib/access/rules";
import { CARD, SECTION_TITLE } from "../shared";
import RuleControl from "./RuleControl";
import { RULE_GROUPS, RULE_HINTS } from "./ruleGroups";

export default function RulesEditor({ rules, saved, onChange }: {
  rules: PlanRules;
  saved: PlanRules;
  onChange: (patch: Partial<PlanRules>) => void;
}) {
  return (
    <div className="space-y-4">
      {RULE_GROUPS.map((group) => (
        <section key={group.id} className={CARD}>
          <h2 className={SECTION_TITLE}><Emblem3D kind={group.emblem} size={28} float={false} />{group.label}</h2>
          <div className="mt-2 divide-y divide-[rgba(197,161,72,0.2)]">
            {RULE_FIELDS.filter((f) => f.group === group.id).map((field) => (
              <div key={field.key} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800">
                    {field.label}
                    {rules[field.key] !== saved[field.key] && <span className="ml-2 text-xs font-bold text-amber-600">modifié</span>}
                  </p>
                  {RULE_HINTS[field.key] && <p className="text-xs text-gray-500">{RULE_HINTS[field.key]}</p>}
                </div>
                <div className="shrink-0"><RuleControl field={field} value={rules[field.key]} onChange={(v) => onChange({ [field.key]: v })} /></div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
