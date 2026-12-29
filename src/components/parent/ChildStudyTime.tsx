"use client";

import { useState } from "react";
import Emblem3D from "@/components/Emblem3D";
import MathText from "@/components/MathText";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import { formatDuration, periodBounds, summarizeStudyTime, type StudyKind, type StudyPeriod, type StudyRow } from "@/lib/studyTime";

const PERIODS = [{ id: "7", label: "7 jours" }, { id: "30", label: "30 jours" }, { id: "all", label: "Tout" }, { id: "custom", label: "Dates" }];
const KINDS = [{ id: "course", label: "Cours" }, { id: "exercise", label: "Exercices" }, { id: "quiz", label: "Quiz" }];
const INPUT = "rounded-lg border border-[rgba(197,161,72,0.3)] bg-white px-3 py-1.5 text-sm";

/** Temps actif de l'enfant sur la période choisie : total, puis détail par cours, exercice et quiz. */
export default function ChildStudyTime({ rows, titles, today }: { rows: StudyRow[]; titles: Record<string, string>; today: string }) {
  const [period, setPeriod] = useState<StudyPeriod>("7");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [kind, setKind] = useState<StudyKind>("course");
  const summary = summarizeStudyTime(rows, periodBounds(period, today, from, to));
  const items = summary.items.filter((i) => i.kind === kind);

  return (
    <div className="bg-white rounded-[20px] p-6 shadow-sm border border-[rgba(197,161,72,0.25)] mb-8">
      <h2 className="text-xl font-bold text-[var(--greek-blue)] flex items-center gap-2">
        <Emblem3D kind="clock" size={28} float={false} />
        Temps passé
      </h2>
      <p className="text-sm text-gray-500 mb-4">Temps avec le contenu à l&apos;écran, compté depuis la mise en place de ce suivi.</p>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="w-fit max-w-full">
          <GlassSegmentedControl options={PERIODS} value={period} onChange={(id) => setPeriod(id as StudyPeriod)} size="sm" />
        </div>
        {period === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
            du <input type="date" aria-label="Début de la période" value={from} max={today} onChange={(e) => setFrom(e.target.value)} className={INPUT} />
            au <input type="date" aria-label="Fin de la période" value={to} max={today} onChange={(e) => setTo(e.target.value)} className={INPUT} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        {[{ label: "Total", value: summary.total }, ...KINDS.map((k) => ({ label: k.label, value: summary.byKind[k.id as StudyKind] }))].map((s) => (
          <div key={s.label} className="rounded-2xl border border-[rgba(197,161,72,0.25)] p-4">
            <p className="text-xl font-bold text-[var(--greek-blue)]">{formatDuration(s.value)}</p>
            <p className="text-xs text-gray-500 font-semibold">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="w-fit max-w-full mb-2">
        <GlassSegmentedControl options={KINDS} value={kind} onChange={(id) => setKind(id as StudyKind)} size="sm" />
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-gray-400 py-3">Aucun temps enregistré sur cette période.</p>
      ) : (
        <ul className="divide-y divide-[var(--greek-gold)]/10 max-h-80 overflow-y-auto">
          {items.map((i) => (
            <li key={i.itemId} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0 truncate text-gray-700"><MathText text={titles[`${i.kind}:${i.itemId}`] ?? "Contenu supprimé"} /></span>
              <span className="shrink-0 font-bold text-[var(--greek-blue)]">{formatDuration(i.seconds)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
