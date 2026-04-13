// src/modules/analytics/constants.ts
//
// Analytics constants shared across the KPI engine.
// Authority: §5.1.2, §5.1.7

/** Default page size for analytics queries */
export const DEFAULT_PAGE_SIZE = 20;

/** Maximum page size (hard ceiling — §2.5.2) */
export const MAX_PAGE_SIZE = 100;

/** Tier A: Live queries against public schema (personal scope) */
export const TIER_A_REFRESH_MS = 0;

/** Tier B: 2-min pg_cron materialized views (team/dept/org) */
export const TIER_B_REFRESH_MS = 120_000;

/** Tier C: 5-min pg_cron strategic composites (org only) */
export const TIER_C_REFRESH_MS = 300_000;

/**
 * Performance bottleneck threshold for refresh_log (seconds).
 * A refresh exceeding this duration is logged as 'performance_bottleneck'.
 */
export const REFRESH_BOTTLENECK_THRESHOLD_S = 30;

/**
 * Canonical KPI handles from T20 (27 KPIs).
 * 20 atomic + 7 strategic composites.
 * Used for type safety across analytics queries.
 */
export const KPI_HANDLES = {
  // Atomic KPIs (20)
  TASK_COMPLETION_RATE: "kpi_task_completion_rate",
  TASK_VOLUME: "kpi_task_volume",
  ATTENDANCE_RATE: "kpi_attendance_rate",
  AVG_CYCLE_TIME: "kpi_avg_cycle_time",
  UTILIZATION_RATE: "kpi_utilization_rate",
  NET_EXECUTION_RATIO: "kpi_net_execution_ratio",
  BLOCKED_TIME_RATIO: "kpi_blocked_time_ratio",
  FIRST_PASS_YIELD: "kpi_first_pass_yield",
  REWORK_RATE: "kpi_rework_rate",
  SLA_COMPLIANCE_RATE: "kpi_sla_compliance_rate",
  INCIDENT_RATE: "kpi_incident_rate",
  MTTR: "kpi_mttr",
  INCIDENT_REOPEN_RATE: "kpi_incident_reopen_rate",
  QUALIFICATION_RATE: "kpi_qualification_rate",
  WIN_RATE: "kpi_win_rate",
  AVG_DEAL_VALUE: "kpi_avg_deal_value",
  PIPELINE_VELOCITY: "kpi_pipeline_velocity",
  DATA_QUALITY_SCORE: "kpi_data_quality_score",
  CORRECTION_RATE: "kpi_correction_rate",
  INGESTION_LATENCY: "kpi_ingestion_latency",

  // Strategic composites (7)
  EXECUTION_HEALTH_INDEX: "kpi_execution_health_index",
  TOTAL_COST_OF_RISK: "kpi_total_cost_of_risk",
  DATA_TRUST_INDEX: "kpi_data_trust_index",
  TEAM_PRODUCTIVITY_SCORE: "kpi_team_productivity_score",
  OPERATIONAL_HEALTH_SCORE: "kpi_operational_health_score",
  DATA_INTEGRITY_SCORE: "kpi_data_integrity_score",
  RISK_EXPOSURE_INDEX: "kpi_risk_exposure_index",
} as const;

export type KpiHandle = (typeof KPI_HANDLES)[keyof typeof KPI_HANDLES];

/**
 * Scope levels for KPI queries.
 * Matches T18 hierarchy: L1 (worker) → L5 (enterprise).
 */
export const SCOPE_LEVELS = {
  WORKER: "worker",
  TEAM: "team",
  DEPARTMENT: "dept",
  ORGANIZATION: "org",
} as const;

export type ScopeLevel = (typeof SCOPE_LEVELS)[keyof typeof SCOPE_LEVELS];
