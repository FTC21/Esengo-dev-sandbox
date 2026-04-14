const SEVERITY_LABELS: Record<string, string> = {
  critical: "CRITIQUE",
  high: "ALERTE",
  medium: "ATTENTION",
  low: "Information",
};

const EVENT_LABELS: Record<string, string> = {
  opened: "Nouveau signal detecte",
  acknowledged: "Signal pris en charge",
  investigating: "Investigation en cours",
  resolved: "Signal resolu",
  escalated: "Signal escalade",
};

const KPI_LABELS: Record<string, string> = {
  kpi_task_completion_rate: "Taux de completion des taches",
  kpi_attendance_rate: "Taux de presence",
  kpi_sla_compliance_rate: "Conformite SLA",
  kpi_rework_rate: "Taux de reprise",
  kpi_incident_rate: "Taux d'incidents",
  kpi_blocked_time_ratio: "Ratio de blocage",
  kpi_mttr: "Temps moyen de resolution",
  kpi_avg_cycle_time: "Duree moyenne du cycle",
  kpi_utilization_rate: "Taux d'utilisation",
  kpi_first_contact_rate: "Taux de premier contact",
  kpi_win_rate: "Taux de conversion",
  kpi_qualification_rate: "Taux de qualification",
  kpi_pipeline_velocity: "Velocite du pipeline",
  kpi_revenue_per_agent: "Rendement par agent",
  kpi_cost_per_acquisition: "Cout d'acquisition",
  kpi_response_time: "Temps de reponse",
  kpi_lead_volume: "Volume de prospects",
  kpi_opportunity_value: "Valeur des opportunites",
  kpi_conversion_time: "Temps de conversion",
  kpi_client_retention_rate: "Taux de retention client",
  kpi_operational_efficiency: "Efficacite operationnelle",
  kpi_commercial_performance: "Performance commerciale",
  kpi_resource_productivity: "Productivite des ressources",
  kpi_quality_index: "Indice de qualite",
  kpi_growth_momentum: "Dynamique de croissance",
  kpi_data_quality_score: "Qualite des donnees",
  kpi_ingestion_latency: "Latence d'ingestion",
  system_refresh: "Rafraichissement systeme",
  system_stale_data: "Donnees obsoletes",
  system_ingestion_gap: "Ecart d'ingestion",
  system_performance_bottleneck: "Goulot de performance",
};

export function buildTitle(
  signal: { kpiHandle: string; severityLevel: string },
): string {
  const severity = SEVERITY_LABELS[signal.severityLevel] ?? signal.severityLevel;
  const kpi = KPI_LABELS[signal.kpiHandle] ?? signal.kpiHandle;
  return `[${severity}] ${kpi}`;
}

export function buildBody(
  signal: {
    kpiHandle: string;
    kpiValue?: number | null;
    thresholdValue?: number | null;
  },
  event: string,
): string {
  const eventLabel = EVENT_LABELS[event] ?? event;
  const kpi = KPI_LABELS[signal.kpiHandle] ?? signal.kpiHandle;

  let body = `${eventLabel} - ${kpi}`;
  if (signal.kpiValue !== null && signal.kpiValue !== undefined) {
    body += ` (valeur: ${Number(signal.kpiValue).toFixed(1)})`;
  }
  if (signal.thresholdValue !== null && signal.thresholdValue !== undefined) {
    body += ` - seuil: ${Number(signal.thresholdValue).toFixed(1)}`;
  }
  return body;
}
