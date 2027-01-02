"use client";

import { useState } from "react";
import FlashQuiz from "@/components/public/FlashQuiz";
import TableColumn from "@/components/mentalMath/TableColumn";
import { PowersList, PrimeGrid } from "@/components/mentalMath/NumberLists";

const PREVIEWS = [
  { id: "entrainement", label: "Calcul mental : à toi de jouer" },
  { id: "tables", label: "Tables de multiplication" },
  { id: "carres", label: "Carrés" },
  { id: "cubes", label: "Cubes" },
  { id: "premiers", label: "Nombres premiers" },
] as const;

const CARD = "rounded-3xl bg-white p-5 sm:p-8 border border-[var(--greek-border)]";

/** Un menu déroulant, et l'aperçu du sujet choisi. */
export default function AutomatismesPreview() {
  const [choice, setChoice] = useState<(typeof PREVIEWS)[number]["id"]>("entrainement");
  return (
    <>
      <label className="mx-auto mb-4 block max-w-sm">
        <span className="sr-only">Sujet à découvrir</span>
        <select value={choice} onChange={(e) => setChoice(e.target.value as typeof choice)} className="w-full rounded-full px-5 py-3 text-center font-semibold text-[var(--greek-blue)]">
          {PREVIEWS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>
      <div className="min-h-[24rem]">
        {choice === "entrainement" ? <FlashQuiz /> : (
          <div className={CARD}>
            {choice === "tables" && <TableColumn n={7} max={10} />}
            {choice === "carres" && <PowersList power={2} max={12} />}
            {choice === "cubes" && <PowersList power={3} max={10} />}
            {choice === "premiers" && <PrimeGrid max={100} />}
          </div>
        )}
      </div>
    </>
  );
}
