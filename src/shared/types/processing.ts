// =============================================================================
// BIS Platform — Event Processing Types
// Authority: WB3 §7.5 (A++ LOCKED)
// Prompt: P20 of 24
// =============================================================================

/** 19 in-memory processing states (T28).
 *  Tracked during synchronous pipeline execution.
 *  NOT persisted as DB columns — observable via logs,
 *  retry queue entries, and quarantine records. */
export const PROCESSING_STATES = {
  // Ingestion (§2.3 Stages 1-2)
  received: "received",
  schemaValidating: "schema_validating",
  schemaValid: "schema_valid",
  schemaRejected: "schema_rejected",
  enriching: "enriching",
  enriched: "enriched",
  // Validation (§2.3 Stage 3 + §7.2)
  businessValidating: "business_validating",
  businessValid: "business_valid",
  businessRejected: "business_rejected",
  // Workflow (§2.3 Stage 4)
  guardChecking: "guard_checking",
  guardPassed: "guard_passed",
  guardRejected: "guard_rejected",
  // Persistence (§2.3 Stage 5)
  persisting: "persisting",
  persisted: "persisted",
  persistFailed: "persist_failed",
  // Audit (§2.3 Stage 6)
  auditing: "auditing",
  // Terminal
  completed: "completed",
  // Recovery
  retryPending: "retry_pending",
  quarantined: "quarantined",
} as const;

export type ProcessingState =
  (typeof PROCESSING_STATES)[keyof typeof PROCESSING_STATES];

/** Terminal states — no further transitions possible */
export const TERMINAL_STATES: ProcessingState[] = [
  "schema_rejected",
  "business_rejected",
  "guard_rejected",
  "completed",
  "quarantined",
];

/** Failure types for retry classification */
export type FailureType = "transient" | "constraint" | "system" | "timeout";

export interface RetryPolicy {
  maxRetries: number;
  baseDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  jitterFactor: number;
  maxRetryWindowMs: number;
}

export interface BatchResult {
  total: number;
  succeeded: number;
  failed: number;
  results: EventProcessingResult[];
}

export interface EventProcessingResult {
  eventId: string;
  status: "completed" | "failed";
  error?: string;
}

/** Quarantine resolution options */
export type QuarantineResolution =
  | "released"
  | "deleted"
  | "corrected"
  | "dead_letter";
