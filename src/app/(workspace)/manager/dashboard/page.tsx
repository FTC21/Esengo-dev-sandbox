import { CompositeScore } from "@/components/dashboard/composite-score";
import { DeviationTable } from "@/components/dashboard/deviation-table";
import { MetricCard } from "@/components/dashboard/metric-card";
import { SignalBannerStrip } from "@/components/dashboard/signal-banner-strip";
import { StaleBadge } from "@/components/dashboard/stale-badge";
import { TimeframeSelector } from "@/components/dashboard/timeframe-selector";
import { appRouter } from "@/server/trpc/router";
import { createTRPCContext } from "@/server/trpc/init";
import { trendArrow } from "@/shared/utils/format";

const kpiLabels: Record<string, string> = {
  kpi_operational_health_score: "Sante operationnelle",
  kpi_team_productivity_score: "Productivite equipe",
  kpi_risk_exposure_index: "Exposition au risque",
  kpi_data_integrity_score: "Integrite des donnees",
  kpi_execution_health_index: "Sante d'execution",
  kpi_data_trust_index: "Confiance donnees",
  kpi_task_completion_rate: "Taux de completion",
  kpi_task_volume: "Volume de taches",
  kpi_blocked_time_ratio: "Ratio de blocage",
  kpi_attendance_rate: "Taux de presence",
  kpi_sla_compliance_rate: "Conformite SLA",
  kpi_rework_rate: "Taux de reprise",
  kpi_first_pass_yield: "Rendement premier passage",
  kpi_qualification_rate: "Taux de qualification",
  kpi_win_rate: "Taux de conversion",
  kpi_pipeline_velocity: "Velocite pipeline",
  kpi_ingestion_latency: "Latence ingestion",
  kpi_incident_rate: "Taux d'incidents",
  kpi_mttr: "Temps moyen resolution",
};

const kpiFormat: Record<string, "percent" | "number" | "days" | "minutes"> = {
  kpi_task_completion_rate: "percent",
  kpi_attendance_rate: "percent",
  kpi_sla_compliance_rate: "percent",
  kpi_rework_rate: "percent",
  kpi_first_pass_yield: "percent",
  kpi_qualification_rate: "percent",
  kpi_win_rate: "percent",
  kpi_blocked_time_ratio: "percent",
  kpi_incident_rate: "percent",
  kpi_task_volume: "number",
  kpi_pipeline_velocity: "days",
  kpi_mttr: "minutes",
  kpi_ingestion_latency: "minutes",
};

export default async function ManagerDashboard({
  searchParams,
}: {
  searchParams: Promise<{ timeframe?: string }>;
}) {
  const params = await searchParams;
  const caller = appRouter.createCaller(await createTRPCContext());
  const timeframe = params.timeframe;

  const feed = await caller.analytics.getManagerSummary({
    timeframe:
      timeframe === "day" || timeframe === "week" || timeframe === "month" || timeframe === "quarter"
        ? timeframe
        : "week",
  });
  const data = feed.data;

  const isL3 = data.scope.level === "department";
  const kv = (handle: string) => data.composites[handle]?.value ?? data.atomicKpis[handle]?.value ?? null;
  const kvTrend = (handle: string) => {
    const entry = data.composites[handle] ?? data.atomicKpis[handle];
    if (!entry) return "—";
    return trendArrow(entry.value, entry.previous);
  };

  const signalMap = new Map<string, "critical" | "high" | "medium" | "low">();
  for (const sig of data.signals) {
    if (!signalMap.has(sig.kpiHandle)) {
      signalMap.set(sig.kpiHandle, sig.severityLevel);
    }
  }
  const signalFor = (handle: string) => signalMap.get(handle) ?? null;

  const deviationRows = data.benchmarks
    .filter((b) => b.target_value !== null)
    .map((b) => ({
      kpiHandle: b.kpi_handle,
      label: kpiLabels[b.kpi_handle] ?? b.kpi_handle,
      actual: kv(b.kpi_handle),
      target: Number(b.target_value),
      format: (kpiFormat[b.kpi_handle] ?? "number") as "percent" | "number",
    }));

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            {isL3 ? "Intelligence departementale" : "Intelligence equipe"}
          </h1>
        </div>
        <TimeframeSelector />
      </div>

      <SignalBannerStrip
        signals={data.signals.map((signal) => ({
          id: signal.id,
          kpiHandle: signal.kpiHandle,
          signalHandle: signal.signalHandle,
          severityLevel: signal.severityLevel,
          kpiValue: signal.kpiValue ? Number(signal.kpiValue) : null,
          thresholdValue: Number(signal.thresholdValue),
        }))}
      />
      <StaleBadge payload={feed} />

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">Performance</h2>
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <CompositeScore
            label="Sante operationnelle"
            value={kv("kpi_operational_health_score")}
            signalState={signalFor("kpi_operational_health_score")}
            trend={kvTrend("kpi_operational_health_score")}
          />
          <CompositeScore
            label="Productivite equipe"
            value={kv("kpi_team_productivity_score")}
            signalState={signalFor("kpi_team_productivity_score")}
          />
          <CompositeScore
            label="Exposition au risque"
            value={kv("kpi_risk_exposure_index")}
            signalState={signalFor("kpi_risk_exposure_index")}
          />
        </div>
        {isL3 && <DeviationTable rows={deviationRows} />}
      </section>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">Execution</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            label="Taux de completion"
            value={kv("kpi_task_completion_rate")}
            format="percent"
            kpiHandle="kpi_task_completion_rate"
            trend={kvTrend("kpi_task_completion_rate")}
            signalState={signalFor("kpi_task_completion_rate")}
          />
          <MetricCard
            label="Volume de taches"
            value={kv("kpi_task_volume")}
            format="number"
            kpiHandle="kpi_task_volume"
            trend={kvTrend("kpi_task_volume")}
            signalState={signalFor("kpi_task_volume")}
          />
          <MetricCard
            label="Ratio de blocage"
            value={kv("kpi_blocked_time_ratio")}
            format="percent"
            kpiHandle="kpi_blocked_time_ratio"
            trend={kvTrend("kpi_blocked_time_ratio")}
            signalState={signalFor("kpi_blocked_time_ratio")}
          />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">Risques &amp; Escalade</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CompositeScore
            label="Exposition au risque"
            value={kv("kpi_risk_exposure_index")}
            signalState={signalFor("kpi_risk_exposure_index")}
          />
          <MetricCard
            label="Taux d'incidents"
            value={kv("kpi_incident_rate")}
            format="percent"
            kpiHandle="kpi_incident_rate"
            trend={kvTrend("kpi_incident_rate")}
            signalState={signalFor("kpi_incident_rate")}
          />
          <MetricCard
            label="Temps moyen resolution"
            value={kv("kpi_mttr")}
            format="minutes"
            kpiHandle="kpi_mttr"
            trend={kvTrend("kpi_mttr")}
            signalState={signalFor("kpi_mttr")}
          />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">Productivite</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CompositeScore
            label="Productivite equipe"
            value={kv("kpi_team_productivity_score")}
            signalState={signalFor("kpi_team_productivity_score")}
          />
          <MetricCard
            label="Presence"
            value={kv("kpi_attendance_rate")}
            format="percent"
            kpiHandle="kpi_attendance_rate"
          />
          <MetricCard
            label="Conformite SLA"
            value={kv("kpi_sla_compliance_rate")}
            format="percent"
            kpiHandle="kpi_sla_compliance_rate"
            trend={kvTrend("kpi_sla_compliance_rate")}
            signalState={signalFor("kpi_sla_compliance_rate")}
          />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">Repartition de la charge</h2>
        <p className="text-sm text-gray-400">Distribution par collaborateur - visualisation detaillee a venir (P12)</p>
      </section>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">Pipeline commercial</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            label="Taux de qualification"
            value={kv("kpi_qualification_rate")}
            format="percent"
            kpiHandle="kpi_qualification_rate"
          />
          <MetricCard
            label="Taux de conversion"
            value={kv("kpi_win_rate")}
            format="percent"
            kpiHandle="kpi_win_rate"
            trend={kvTrend("kpi_win_rate")}
            signalState={signalFor("kpi_win_rate")}
          />
          <MetricCard
            label="Velocite pipeline"
            value={kv("kpi_pipeline_velocity")}
            format="days"
            kpiHandle="kpi_pipeline_velocity"
          />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">Qualite &amp; Conformite</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CompositeScore
            label="Integrite des donnees"
            value={kv("kpi_data_integrity_score")}
            signalState={signalFor("kpi_data_integrity_score")}
          />
          <MetricCard
            label="Rendement 1er passage"
            value={kv("kpi_first_pass_yield")}
            format="percent"
            kpiHandle="kpi_first_pass_yield"
          />
          <MetricCard
            label="Taux de reprise"
            value={kv("kpi_rework_rate")}
            format="percent"
            kpiHandle="kpi_rework_rate"
            trend={kvTrend("kpi_rework_rate")}
            signalState={signalFor("kpi_rework_rate")}
          />
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wider text-gray-500">
          Systeme &amp; Discipline des donnees
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CompositeScore
            label="Confiance donnees"
            value={kv("kpi_data_trust_index")}
            signalState={signalFor("kpi_data_trust_index")}
          />
          <MetricCard
            label="Latence ingestion"
            value={kv("kpi_ingestion_latency")}
            format="minutes"
            kpiHandle="kpi_ingestion_latency"
            trend={kvTrend("kpi_ingestion_latency")}
            signalState={signalFor("kpi_ingestion_latency")}
          />
          <CompositeScore
            label="Sante d'execution"
            value={kv("kpi_execution_health_index")}
            signalState={signalFor("kpi_execution_health_index")}
          />
        </div>
      </section>
    </div>
  );
}
