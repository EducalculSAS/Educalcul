"use client";

import CrossMark from "@/components/ui/CrossMark";
import { useState } from "react";

import CheckMark from "@/components/ui/CheckMark";
import GlassCloseButton from "@/components/ui/GlassCloseButton";
import { FEATURE_ROWS, featureValue, intervalLabel } from "@/lib/planFeatures";
import { formatEuros } from "@/lib/seo/pricing";

/* Une colonne du comparateur. */
export interface CompareItem {
  key: string; // plan-<id>
  name: string;
  price: number;
  billing_interval: string;
  features: Record<string, boolean | number | string | null>;
}

/* ─── Comparison table (driven by generic CompareItem list) ─── */
export default function ComparisonTable({
  items,
  onRemove,
}: {
  items: CompareItem[];
  onRemove: (key: string) => void;
}) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  return (
    <div className="overflow-x-auto overflow-y-hidden rounded-2xl border border-gray-100 shadow-sm">
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr>
            <th
              className="sticky top-0 z-20 text-left px-6 py-5 text-xs font-semibold"
              style={{
                background: "var(--greek-blue)",
                color: "rgba(255,255,255,0.55)",
                width: "34%",
              }}
            >
              Fonctionnalité
            </th>
            {items.map((item) => (
              <th
                key={item.key}
                className="sticky top-0 z-20 text-center px-4 py-0"
                style={{ background: "var(--greek-blue)", minWidth: 150 }}
              >
                <div className="py-5 relative">
                  <GlassCloseButton variant="dark" size="sm" className="absolute top-2 right-2" onClick={() => onRemove(item.key)} aria-label="Retirer de la comparaison" />
                  <div
                    className="font-bold text-sm"
                    style={{ color: "rgba(255,255,255,0.9)" }}
                  >
                    {item.name}
                  </div>
                  <div className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-white">
                    {Number(item.price) === 0
                      ? "Gratuit"
                      : `${formatEuros(item.price)} €`}
                    {Number(item.price) > 0 && (
                      <span
                        className="text-xs font-normal ml-0.5"
                        style={{ color: "rgba(255,255,255,0.55)" }}
                      >
                        {intervalLabel(item.billing_interval)}
                      </span>
                    )}
                  </div>
                </div>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {FEATURE_ROWS.map((row, rIdx) => (
            <tr
              key={row.key}
              onMouseEnter={() => setHoveredRow(rIdx)}
              onMouseLeave={() => setHoveredRow(null)}
              style={{
                background:
                  hoveredRow === rIdx
                    ? "rgba(197,161,72,0.04)"
                    : rIdx % 2 === 0
                      ? "white"
                      : "var(--greek-cream)",
              }}
            >
              <td
                className="px-6 py-4 border-b"
                style={{ borderColor: "var(--greek-border)" }}
              >
                <span className="text-sm font-medium" style={{ color: "var(--greek-blue)" }}>{row.label}</span>
                {/* Explication toujours visible : au survol seul, elle était inaccessible sur téléphone. */}
                {row.tip && <span className="block text-xs text-gray-500">{row.tip}</span>}
              </td>

              {items.map((item) => {
                const { label, included } = featureValue(row.key, item);
                return (
                  <td
                    key={item.key}
                    className="px-4 py-4 text-center border-b"
                    style={{ borderColor: "var(--greek-border)" }}
                  >
                    {included ? (
                      label === "Inclus" ? (
                        <div className="flex justify-center">
                          <div
                            className="w-6 h-6 rounded-full flex items-center justify-center"
                            style={{ background: "rgba(197,161,72,0.12)" }}
                          >
                            <CheckMark
                              className="w-3.5 h-3.5"
                             
                              aria-label="Inclus" />
                          </div>
                        </div>
                      ) : (
                        <span
                          className="text-xs font-semibold px-2 py-1 rounded-lg"
                          style={{
                            background: "rgba(197,161,72,0.08)",
                            color: "var(--text-dark)",
                          }}
                        >
                          {label}
                        </span>
                      )
                    ) : (
                      <div className="flex justify-center">
                        <CrossMark
                          className="w-4 h-4 text-gray-200"
                          aria-label="Non inclus"
                        />
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
