import { MetricCard } from "@/components/dashboard/metric-card";
import { StaleBadge } from "@/components/dashboard/stale-badge";
import { TimeframeSelector } from "@/components/dashboard/timeframe-selector";
import { appRouter } from "@/server/trpc/router";
import { createTRPCContext } from "@/server/trpc/init";
import { formatNumber, formatPercent, formatXOF, trendArrow } from "@/shared/utils/format";

const KPI_FORMAT: Record<string, "percent" | "number" | "xof" | "days" | "minutes"> = {
  kpi_task_completion_rate: "percent",
  kpi_attendance_rate: "percent",
  kpi_sla_compliance_rate: "percent",
  kpi_rework_rate: "percent",
  kpi_first_pass_yield: "percent",
  kpi_qualification_rate: "percent",
  kpi_win_rate: "percent",
  kpi_blocked_time_ratio: "percent",
  kpi_incident_rate: "percent",
  kpi_reopen_rate: "percent",
  kpi_utilization_rate: "percent",
  kpi_net_execution_ratio: "percent",
  kpi_task_volume: "number",
  kpi_pipeline_velocity: "days",
  kpi_mttr: "minutes",
  kpi_avg_cycle_time: "minutes",
  kpi_ingestion_latency: "minutes",
  kpi_avg_deal_value: "xof",
  kpi_cost_per_task: "xof",
  kpi_total_cost_of_risk: "xof",
};

const KPI_LABELS: Record<string, string> = {
  kpi_task_completion_rate: "Taux de complétion",
  kpi_task_volume: "Volume de tâches",
  kpi_blocked_time_ratio: "Ratio de blocage",
  kpi_attendance_rate: "Taux de présence",
  kpi_sla_compliance_rate: "Conformité SLA",
  kpi_rework_rate: "Taux de reprise",
  kpi_first_pass_yield: "Rendement premier passage",
  kpi_qualification_rate: "Taux de qualification",
  kpi_win_rate: "Taux de conversion",
  kpi_pipeline_velocity: "Vélocité pipeline",
  kpi_ingestion_latency: "Latence ingestion",
  kpi_incident_rate: "Taux d'incidents",
  kpi_mttr: "Temps moyen résolution",
  kpi_reopen_rate: "Taux de réouverture",
  kpi_avg_deal_value: "Valeur moyenne des affaires",
  kpi_cost_per_task: "Coût par tâche",
  kpi_total_cost_of_risk: "Coût total du risque",
  kpi_utilization_rate: "Taux d'utilisation",
  kpi_net_execution_ratio: "Ratio d'exécution net",
  kpi_avg_cycle_time: "Durée moyenne de cycle",
};

export default async function KpiDrillDown({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ timeframe?: string }>;
}) {
  const { handle } = await params;
  const sp = await searchParams;
  const caller = appRouter.createCaller(await createTRPCContext());

  const timeframe =
    sp.timeframe === "day" || sp.timeframe === "week" || sp.timeframe === "month" || sp.timeframe === "quarter"
      ? sp.timeframe
      : "week";

  const feed = await caller.analytics.getManagerDrilldown({
    kpiHandle: handle,
    timeframe,
  });

  const label = KPI_LABELS[handle] ?? handle;
  const kpiFormat = KPI_FORMAT[handle] ?? "number";
  const formatValue = (value: number) => {
    switch (kpiFormat) {
      case "percent":
        return formatPercent(value);
      case "xof":
        return formatXOF(value);
      case "days":
        return `${formatNumber(value, 0)} j`;
      case "minutes":
        return `${formatNumber(value, 0)} min`;
      default:
        return formatNumber(value);
    }
  };

  const latest = feed.data.timeseries[feed.data.timeseries.length - 1];
  const previous = feed.data.timeseries.length > 1 ? feed.data.timeseries[feed.data.timeseries.length - 2] : null;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">{label}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Détail de l&apos;indicateur · {feed.data.timeseries.length} points de données
          </p>
        </div>
        <TimeframeSelector />
      </div>

      <StaleBadge payload={feed} />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Valeur actuelle"
          value={latest ? Number(latest.kpi_value) : null}
          format={kpiFormat}
          trend={latest && previous ? trendArrow(Number(latest.kpi_value), Number(previous.kpi_value)) : undefined}
        />
        <MetricCard
          label="Cible"
          value={feed.data.benchmark?.target_value ? Number(feed.data.benchmark.target_value) : null}
          format={kpiFormat}
        />
        <MetricCard
          label="Écart"
          value={
            latest && feed.data.benchmark?.target_value
              ? Number(latest.kpi_value) - Number(feed.data.benchmark.target_value)
              : null
          }
          format={kpiFormat}
        />
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-gray-500">Évolution</h2>
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-xs text-gray-500">
                <th className="px-4 py-2">Date</th>
                <th className="px-4 py-2 text-right">Valeur</th>
              </tr>
            </thead>
            <tbody>
              {feed.data.timeseries
                .slice(-10)
                .reverse()
                .map((row, index) => (
                  <tr key={`${String(row.event_date)}-${index}`} className="border-b border-gray-100">
                    <td className="px-4 py-2 text-gray-700">
                      {new Date(row.event_date).toLocaleDateString("fr-CI", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </td>
                    <td className="px-4 py-2 text-right font-medium">{formatValue(Number(row.kpi_value))}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      {feed.data.signals.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-gray-500">Signaux actifs</h2>
          <div className="space-y-2">
            {feed.data.signals.map((signal) => (
              <div key={signal.id} className="rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
                {signal.signalHandle} - {signal.severityLevel}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
