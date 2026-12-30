"use client";

import { useState } from "react";
import { Copy, RotateCcw, Wand2 } from "lucide-react";
import Emblem3D from "@/components/Emblem3D";
import GlassMenu from "@/components/ui/GlassMenu";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import GlassSwitch from "@/components/ui/GlassSwitch";
import { describeRules } from "@/lib/access/describe";
import { PRESETS, applyPreset, defaultRules, sameRules } from "@/lib/access/presets";
import { rulesFromPlan } from "@/lib/access/rules";
import { groupPlans } from "@/lib/planGroups";
import { CARD, SECTION_TITLE } from "../shared";
import { sortPlans, type AdminPlan } from "../types";
import LevelPreview from "./LevelPreview";
import RulesCompare from "./RulesCompare";
import RulesEditor from "./RulesEditor";
import SaveRules from "./SaveRules";
import type { RuleDrafts } from "./useRuleDrafts";

export default function RestrictionsTab({ plans, drafts, counts, family, onFamily }: {
  plans: AdminPlan[];
  drafts: RuleDrafts;
  counts: Map<string, number>;
  family: string;
  onFamily: (key: string) => void;
}) {
  const [view, setView] = useState("edit");
  const [perDuration, setPerDuration] = useState(false);
  const [duration, setDuration] = useState("");
  const groups = groupPlans(sortPlans(plans));
  const group = groups.find((g) => g.key === family) ?? groups[0];
  if (!group) return <p className="text-center text-gray-500 py-16">Créez d&apos;abord une formule.</p>;

  const shown = group.plans.find((p) => p.id === duration) ?? group.plans[0];
  const targets = perDuration ? [shown] : group.plans;
  const rules = drafts.rulesOf(shown);
  const diverges = !perDuration && group.plans.some((p) => !sameRules(drafts.rulesOf(p), rules));
  const columns = groups.flatMap((g) => {
    const same = g.plans.every((p) => sameRules(drafts.rulesOf(p), drafts.rulesOf(g.plans[0])));
    return same ? [{ key: g.key, name: g.name, rules: drafts.rulesOf(g.plans[0]) }] : g.plans.map((p) => ({ key: p.id, name: p.name, rules: drafts.rulesOf(p) }));
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <GlassSegmentedControl className="max-w-full" size="sm" options={[{ id: "edit", label: "Régler" }, { id: "compare", label: "Comparer" }]} value={view} onChange={setView} />
        {view === "edit" && <GlassSegmentedControl className="max-w-full" size="sm" options={groups.map((g) => ({ id: g.key, label: g.name }))} value={group.key} onChange={onFamily} />}
        {view === "edit" && (
          <GlassMenu
            label={`Préréglages pour ${group.name}`}
            button={{ icon: Wand2, text: "Préréglages" }}
            items={[
              ...PRESETS.map((p) => ({ label: p.label, icon: Wand2, onSelect: () => drafts.set(targets, (cur) => applyPreset(p.rules, cur)) })),
              ...groups.filter((g) => g.key !== group.key).map((g) => ({ label: `Copier ${g.name}`, icon: Copy, onSelect: () => drafts.set(targets, (cur) => applyPreset(drafts.rulesOf(g.plans[0]), cur)) })),
              { label: "Remise à zéro", icon: RotateCcw, danger: true, onSelect: () => targets.forEach((p) => drafts.set([p], () => defaultRules(p))) },
            ]}
          />
        )}
      </div>

      {view === "compare" ? <RulesCompare columns={columns} /> : (
        <>
          {group.plans.length > 1 && (
            <div className="flex flex-wrap items-center gap-3">
              <GlassSwitch checked={perDuration} onChange={setPerDuration} label="Régler chaque durée séparément" />
              <span className="text-sm text-gray-600">Régler chaque durée séparément</span>
              {perDuration && <GlassSegmentedControl className="max-w-full" size="sm" options={group.plans.map((p) => ({ id: p.id, label: p.name }))} value={shown.id} onChange={setDuration} />}
            </div>
          )}
          {diverges && <p className="text-sm font-semibold text-amber-700 bg-amber-50 rounded-xl px-4 py-2">Les durées de {group.name} n&apos;ont pas les mêmes droits (ceux de « {shown.name} » sont affichés). La prochaine modification d&apos;une règle ou d&apos;un préréglage les réalignera.</p>}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_26rem] gap-4 items-start">
            <RulesEditor
              rules={rules}
              saved={rulesFromPlan(shown)}
              // Les durées réunies repartent toutes des règles affichées.
              onChange={(patch) => drafts.set(targets, () => ({ ...rules, ...patch }))}
            />
            <section className={CARD}>
              <h2 className={SECTION_TITLE}><Emblem3D kind="profile" size={28} float={false} />Ce qu&apos;un élève voit</h2>
              <p className="text-sm text-gray-500 mb-3">Formule {perDuration ? shown.name : group.name}</p>
              <ul className="space-y-1.5 mb-4 text-sm text-gray-700 list-disc pl-5">
                {describeRules(rules).map((line, i) => <li key={i}>{line}</li>)}
              </ul>
              <LevelPreview rules={rules} />
            </section>
          </div>
        </>
      )}
      <SaveRules drafts={drafts} counts={counts} />
    </div>
  );
}
