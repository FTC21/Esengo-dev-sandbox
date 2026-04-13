// =============================================================================
// BIS Platform - Signal Engine Constants
// Authority: WB3 §5.4 (Signal & Alert Engine)
// Prompt: P08 of 24
// =============================================================================

/** T21 Part B - 5 Signal Types */
export const SIGNAL_HANDLES = {
  WARNING: "signal_warning",
  BREACH: "signal_breach",
  CRITICAL: "signal_critical",
  TREND_DECLINE: "signal_trend_decline",
  DATA_ANOMALY: "signal_data_anomaly",
} as const;

/** Signal Lifecycle States (§5.4.6) */
export const SIGNAL_STATUS = {
  OPEN: "open",
  ACKNOWLEDGED: "acknowledged",
  INVESTIGATING: "investigating",
  RESOLVED: "resolved",
} as const;

/** Signal Severity Levels (§5.4.3) */
export const SIGNAL_SEVERITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
} as const;

/** Escalation Time Thresholds in hours (§5.4.7) */
export const ESCALATION_THRESHOLDS_HOURS = {
  L1_TO_L2: 4,
  L2_TO_L3: 24,
  L3_TO_L4: 48,
  L4_TO_L5: 72,
  IMMEDIATE_CRITICAL: 0,
} as const;

/** Hierarchy Level Labels */
export const SCOPE_LEVELS = {
  L1: "L1", // Worker
  L2: "L2", // Team Supervisor
  L3: "L3", // Department Manager
  L4: "L4", // Executive
  L5: "L5", // CEO
} as const;

/** Threshold direction classification */
export const THRESHOLD_TYPES = {
  LOWER_BOUND: "lower_bound",
  UPPER_BOUND: "upper_bound",
  TREND_DECLINE: "trend_decline",
  COMPOSITE: "composite",
} as const;

/**
 * Notification dispatch boundaries (§5.4.7 One-Per-State Rule)
 * Only these state transitions trigger external notifications.
 * All other transitions are dashboard-only updates.
 */
export const EXTERNAL_NOTIFICATION_TRIGGERS = [
  "open",
  "resolved",
  "escalated",
] as const;
