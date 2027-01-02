"use client";

import { Delete } from "lucide-react";
import GlassChoice from "@/components/ui/GlassChoice";
import Tex from "./Tex";

const NUMBER_KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "−", "0", ","];
const ALGEBRA_KEYS = ["7", "8", "9", "x", "4", "5", "6", "x²", "1", "2", "3", "+", "(", "0", ")", "−"];

/** Clavier affiché sous la question : chiffres, moins et « x² » sous le pouce, sans clavier du téléphone. */
export default function AnswerPad({ algebra, onKey, onErase, disabled }: { algebra: boolean; onKey: (k: string) => void; onErase: () => void; disabled: boolean }) {
  const keys = algebra ? ALGEBRA_KEYS : NUMBER_KEYS;
  return (
    <div className={`grid gap-2 mx-auto w-full max-w-xs ${algebra ? "grid-cols-4" : "grid-cols-3"}`} onPointerDown={(e) => e.preventDefault()}>
      {keys.map((k) => (
        <GlassChoice key={k} shape="key" lite aria-label={k} disabled={disabled} onClick={() => onKey(k)} className="min-h-[48px] text-lg font-bold">
          <Tex>{k}</Tex>
        </GlassChoice>
      ))}
      <GlassChoice shape="key" lite disabled={disabled} onClick={onErase} aria-label="Effacer" className={`min-h-[48px] flex items-center justify-center ${algebra ? "col-span-4" : ""}`}>
        <Delete className="w-5 h-5" aria-hidden="true" />
      </GlassChoice>
    </div>
  );
}
