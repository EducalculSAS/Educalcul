"use client";

import { useState } from "react";
import GlassSegmentedControl from "@/components/ui/GlassSegmentedControl";
import PrintButton from "./PrintButton";
import TableColumn from "./TableColumn";
import Tex from "./Tex";
import { range } from "@/lib/mentalMath/numbers";

/** La grille des produits : on touche ou survole une case, sa ligne et sa colonne s'allument. Ou bien une table seule. */
export default function TablesGrid({ max }: { max: number }) {
  const [table, setTable] = useState(0);
  const [cell, setCell] = useState<{ r: number; c: number } | null>(null);
  const numbers = range(1, max);
  const cellClass = (r: number, c: number) =>
    cell?.r === r && cell.c === c ? "bg-[var(--greek-blue)] text-white font-bold"
      : cell && (cell.r === r || cell.c === c) ? "bg-[rgba(197,161,72,0.28)] font-semibold"
        : r === c ? "bg-[rgba(197,161,72,0.1)]" : "";
  // Fond plein : la première colonne reste en place et les cases défilent dessous.
  const head = (on: boolean) => `font-bold p-1 border-r border-b border-[rgba(197,161,72,0.35)] ${on ? "bg-[var(--greek-gold)] text-[#0f1e3a]" : "bg-white"}`;

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <GlassSegmentedControl
          size="sm"
          className="max-w-full"
          options={[{ id: "0", label: "Toute la grille" }, ...range(2, max).map((n) => ({ id: String(n), label: String(n) }))]}
          value={String(table)}
          onChange={(id) => setTable(Number(id))}
        />
      </div>

      {table ? <TableColumn n={table} max={max} /> : (
        <>
          <p aria-live="polite" className="text-center text-xl font-bold text-[var(--greek-blue)] tabular-nums">
            {cell ? <Tex>{`${cell.r} × ${cell.c} = ${cell.r * cell.c}`}</Tex> : "Touche une case"}
          </p>
          <div className="print-sheet overflow-x-auto overflow-y-hidden">
            <table className="mx-auto border-separate border-spacing-0 border-l border-t border-[rgba(197,161,72,0.35)] text-center [font-family:KaTeX_Main,serif] text-xs sm:text-sm text-gray-800" onMouseLeave={() => setCell(null)}>
              <caption className="sr-only">Table de multiplication de 1 à {max}</caption>
              <thead>
                <tr>
                  <th scope="col" className={`${head(false)} sticky left-0`}>×</th>
                  {numbers.map((c) => <th key={c} scope="col" className={head(cell?.c === c)}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {numbers.map((r) => (
                  <tr key={r}>
                    <th scope="row" className={`${head(cell?.r === r)} sticky left-0`}>{r}</th>
                    {numbers.map((c) => (
                      <td
                        key={c}
                        onMouseEnter={() => setCell({ r, c })}
                        onClick={() => setCell({ r, c })}
                        className={`p-1 min-w-[1.9rem] h-8 border-r border-b border-[rgba(197,161,72,0.25)] cursor-pointer ${cellClass(r, c)}`}
                      >
                        {r * c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <div className="flex justify-center"><PrintButton /></div>
    </div>
  );
}
