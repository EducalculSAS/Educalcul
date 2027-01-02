"use client";

import { useState, type ReactNode } from "react";
import Emblem3D, { type EmblemKind } from "@/components/Emblem3D";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import Trainer from "./Trainer";
import TablesGrid from "./TablesGrid";
import PrimeTester from "./PrimeTester";
import { PowersList, PrimeGrid } from "./NumberLists";
import type { ThemeId } from "@/lib/mentalMath/themes";

const TABS = [
  { id: "train", label: "S'entraîner" },
  { id: "tables", label: "Tables" },
  { id: "powers", label: "Carrés et cubes" },
  { id: "primes", label: "Premiers" },
];

function Card({ emblem, title, children }: { emblem: EmblemKind; title: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-[20px] p-4 sm:p-6 shadow-sm border border-[rgba(197,161,72,0.25)] space-y-4">
      <h2 className="text-xl font-bold text-[var(--greek-blue)] flex items-center gap-3">
        <Emblem3D kind={emblem} size={28} float={false} /> {title}
      </h2>
      {children}
    </section>
  );
}

export default function ChildMentalMath({ themes, recommended, tableMax }: { themes: ThemeId[]; recommended: ThemeId[]; tableMax: number }) {
  const [tab, setTab] = useState("train");
  return (
    <div className="space-y-6">
      <div className="flex justify-center"><GlassSegmentedControl size="sm" options={TABS} value={tab} onChange={setTab} /></div>
      {tab === "train" && <Card emblem="target" title="S'entraîner"><Trainer themes={themes} recommended={recommended} /></Card>}
      {tab === "tables" && <Card emblem="book" title="Tables de multiplication"><TablesGrid max={tableMax} /></Card>}
      {tab === "powers" && (
        <>
          <Card emblem="puzzle" title="Les carrés"><PowersList power={2} max={30} /></Card>
          <Card emblem="stairs" title="Les cubes"><PowersList power={3} max={20} /></Card>
        </>
      )}
      {tab === "primes" && <Card emblem="star" title="Les nombres premiers"><PrimeTester /><PrimeGrid /></Card>}
    </div>
  );
}
