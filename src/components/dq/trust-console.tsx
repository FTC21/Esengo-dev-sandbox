"use client";

import { useState } from "react";
import { api } from "@/lib/trpc";
import type { DQMonitorSummary } from "@/shared/types/data-quality";

const DIMENSION_LABELS: Record<string, string> = {
  validation: "Validation",
  freshness: "Fraicheur",
  completeness: "Completude",
  consistency: "Coherence",
};

const TREND_ICONS: Record<string, string> = {
  improving: "↑",
  stable: "→",
  declining: "↓",
};

function scoreColor(score: number): string {
  if (score >= 90) return "text-green-700";
  if (score >= 75) return "text-blue-700";
  if (score >= 60) return "text-amber-700";
  if (score >= 40) return "text-orange-700";
  return "text-red-700";
}

function scoreBg(score: number): string {
  if (score >= 90) return "bg-green-100";
  if (score >= 75) return "bg-blue-100";
  if (score >= 60) return "bg-amber-100";
  if (score >= 40) return "bg-orange-100";
  return "bg-red-100";
}

export function TrustConsole() {
  const [filterDimension, setFilterDimension] = useState<string>("");
  const { data, isLoading } = api.analytics.getReportingTrust.useQuery(undefined, {
    refetchInterval: 60_000,
  });

  if (isLoading || !data) {
    return <div className="py-4 text-sm text-gray-400">Chargement...</div>;
  }

  const { dti, monitors, alerts } = data.data;
  const filtered = filterDimension
    ? monitors.filter((monitor) => monitor.dimension === filterDimension)
    : monitors;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-lg border border-gray-200 p-4">
        <div className={`text-3xl font-bold ${scoreColor(dti.overall)}`}>{dti.overall.toFixed(1)}%</div>
        <div className="text-sm text-gray-600">
          <div className="font-medium">Indice de confiance des donnees</div>
          <div>
            Tendance: {TREND_ICONS[dti.trend]}{" "}
            {dti.trend === "improving" ? "En hausse" : dti.trend === "declining" ? "En baisse" : "Stable"}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {Object.entries(DIMENSION_LABELS).map(([key, label]) => {
          const score = dti[key as keyof typeof dti] as number;
          return (
            <div key={key} className={`rounded-lg p-3 ${scoreBg(score)}`}>
              <div className="text-xs text-gray-500">{label}</div>
              <div className={`text-lg font-semibold ${scoreColor(score)}`}>
                {typeof score === "number" ? score.toFixed(1) : "-"}%
              </div>
            </div>
          );
        })}
      </div>

      {alerts.length > 0 ? (
        <div className="space-y-1">
          {alerts.map((alert) => (
            <div key={alert.signalHandle} className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
              {alert.messageFr}
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setFilterDimension("")}
          className={`rounded px-3 py-1 text-xs ${
            !filterDimension ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-600"
          }`}
        >
          Tous
        </button>
        {Object.entries(DIMENSION_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterDimension(key)}
            className={`rounded px-3 py-1 text-xs ${
              filterDimension === key ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200">
        <table className="w-full text-xs">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-gray-500">Moniteur</th>
              <th className="px-3 py-2 text-right font-medium text-gray-500">Score</th>
              <th className="px-3 py-2 text-center font-medium text-gray-500">Tendance</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((monitor: DQMonitorSummary) => (
              <tr key={monitor.handle} className="border-t border-gray-100">
                <td className="px-3 py-2 text-gray-700">{monitor.labelFr}</td>
                <td className={`px-3 py-2 text-right font-medium ${scoreColor(monitor.score)}`}>
                  {monitor.score.toFixed(1)}%
                </td>
                <td className="px-3 py-2 text-center">{TREND_ICONS[monitor.trend] ?? "→"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
