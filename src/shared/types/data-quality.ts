// =============================================================================
// BIS Platform — Data Quality Types
// Authority: WB3 §7.3 (A++ LOCKED)
// Prompt: P18 of 24
// =============================================================================

export type DQDimension = "validation" | "freshness" | "completeness" | "consistency";

export type DQTrend = "improving" | "stable" | "declining";

export interface DQMonitor {
  handle: string;
  dimension: DQDimension;
  labelFr: string;
  schedule: "real-time" | "hourly" | "daily";
  evaluate: (ctx: DQContext) => Promise<DQMonitorResult>;
}

export interface DQContext {
  organizationId: string;
  evaluationDate: Date;
  lookbackWindow: "24h" | "7d" | "30d";
}

export interface DQMonitorResult {
  monitorHandle: string;
  score: number;
  rawValue: number;
  unit: string;
  details?: Record<string, unknown>;
  evaluatedAt: Date;
}

/** DTI payload served by analytics.getReportingTrust */
export interface DataTrustIndexPayload {
  dti: {
    overall: number;
    validation: number;
    freshness: number;
    completeness: number;
    consistency: number;
    trend: DQTrend;
    evaluatedAt: string;
  };
  monitors: DQMonitorSummary[];
  alerts: DQAlert[];
}

export interface DQMonitorSummary {
  handle: string;
  labelFr: string;
  dimension: string;
  score: number;
  trend: DQTrend;
  evaluatedAt: string;
}

export interface DQAlert {
  signalHandle: string;
  severity: string;
  messageFr: string;
  triggeredAt: string;
}
