import type { RetryPolicy } from "@/shared/types/processing";

/** Default retry policy (§7.5.4):
 *  - Max 3 attempts
 *  - Exponential backoff: 5s -> 20s -> 80s (multiplier=4)
 *  - +/-20% jitter to prevent thundering herd
 *  - 30-minute max window */
export const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxRetries: 3,
  baseDelayMs: 5000,
  maxDelayMs: 120000,
  backoffMultiplier: 4,
  jitterFactor: 0.2,
  maxRetryWindowMs: 1800000,
};

/** Calculate delay for a given retry attempt (1-based).
 *  Attempt 1: ~5s, Attempt 2: ~20s, Attempt 3: ~80s */
export function calculateRetryDelay(
  attempt: number,
  policy: RetryPolicy = DEFAULT_RETRY_POLICY,
): number {
  const baseDelay = Math.min(
    policy.baseDelayMs * Math.pow(policy.backoffMultiplier, attempt - 1),
    policy.maxDelayMs,
  );
  const jitter = baseDelay * policy.jitterFactor * (Math.random() * 2 - 1);
  return Math.round(baseDelay + jitter);
}
