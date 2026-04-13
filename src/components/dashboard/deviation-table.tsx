"use client";

import { useState } from "react";
import { formatNumber, formatPercent } from "@/shared/utils/format";

interface DeviationRow {
  kpiHandle: string;
  label: string;
  actual: number | null;
  target: number | null;
  format: "percent" | "number";
}

export function DeviationTable({ rows }: { rows: DeviationRow[] }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const sorted = [...rows].sort((a, b) => {
    const deltaA = a.actual !== null && a.target !== null ? Math.abs(a.actual - a.target) : 0;
    const deltaB = b.actual !== null && b.target !== null ? Math.abs(b.actual - b.target) : 0;
    return deltaB - deltaA;
  });

  const visibleRows = isExpanded ? sorted : sorted.slice(0, 5);

  if (rows.length === 0) {
    return <p className="py-2 text-sm text-gray-400">Pas de donnees de deviation</p>;
  }

  return (
    <div className="mt-4">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-gray-500">
            <th className="pb-2">Indicateur</th>
            <th className="pb-2 text-right">Reel</th>
            <th className="pb-2 text-right">Cible</th>
            <th className="pb-2 text-right">Ecart</th>
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((row) => {
            const delta = row.actual !== null && row.target !== null ? row.actual - row.target : null;
            const deltaColor = delta === null ? "text-gray-400" : delta >= 0 ? "text-green-600" : "text-red-600";

            return (
              <tr key={row.kpiHandle} className="border-b border-gray-100">
                <td className="py-2 text-gray-700">{row.label}</td>
                <td className="py-2 text-right font-medium">
                  {row.actual !== null
                    ? row.format === "percent"
                      ? formatPercent(row.actual)
                      : formatNumber(row.actual)
                    : "—"}
                </td>
                <td className="py-2 text-right text-gray-500">
                  {row.target !== null
                    ? row.format === "percent"
                      ? formatPercent(row.target)
                      : formatNumber(row.target)
                    : "—"}
                </td>
                <td className={`py-2 text-right font-medium ${deltaColor}`}>
                  {delta !== null
                    ? `${delta >= 0 ? "+" : ""}${row.format === "percent" ? formatPercent(delta) : formatNumber(delta)}`
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length > 5 && (
        <button onClick={() => setIsExpanded(!isExpanded)} className="mt-2 text-xs text-blue-600 hover:text-blue-800">
          {isExpanded ? "Reduire" : `Voir les ${rows.length} indicateurs`}
        </button>
      )}
    </div>
  );
}
