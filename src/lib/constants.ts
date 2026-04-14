// =============================================================================
// BIS Platform - Operational Constants
// Authority: WB3 §3.5 (Offline Resilience)
// Prompt: P14 of 24
// =============================================================================

/** Connectivity degraded detection threshold (§3.5.3) */
export const DEGRADED_TIMEOUT_MS = 10_000;

/** Maximum retry attempts per queued mutation (§3.5.4) */
export const MAX_RETRIES = 5;

/** Base delay for exponential backoff in ms (§3.5.4) */
export const BASE_DELAY_MS = 1_000;

/** Maximum backoff delay in ms */
export const MAX_DELAY_MS = 16_000;

/** Maximum queue size before hard-stop (§3.5.4) */
export const MAX_QUEUE_SIZE = 50;

/** Pacing delay between successful flushes to prevent 3G congestion */
export const SUCCESS_PACING_MS = 250;

/** sessionStorage key for the retry queue */
export const QUEUE_STORAGE_KEY = "bis_retry_queue";
