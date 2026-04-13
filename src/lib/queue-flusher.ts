import { isTRPCClientError } from "@trpc/client";
import {
  getQueue,
  removeFromQueue,
  updateQueueEntry,
  getRetryDelay,
  hasExceededRetries,
  MAX_RETRIES,
} from "@/lib/retry-queue";

export type FlushResult = {
  flushed: number;
  failed: number;
  authExpired: boolean;
};

function isAuthStopError(error: unknown): boolean {
  if (!isTRPCClientError(error)) return false;
  const code = error.data?.code;
  const httpStatus = error.data?.httpStatus;
  return (
    code === "UNAUTHORIZED" ||
    code === "FORBIDDEN" ||
    httpStatus === 401 ||
    httpStatus === 403
  );
}

/**
 * Flush all pending queue entries.
 * @param executeMutation - function that calls the actual tRPC mutation
 *   signature: (procedurePath, input) => Promise<unknown>
 */
export async function flushQueue(
  executeMutation: (procedurePath: string, input: unknown) => Promise<unknown>,
): Promise<FlushResult> {
  let flushed = 0;
  let failed = 0;
  let authExpired = false;

  while (true) {
    const queue = getQueue();
    const entry = queue.find((e) => e.status !== "failed");
    if (!entry) break;

    if (hasExceededRetries(entry)) {
      updateQueueEntry(entry.id, {
        status: "failed",
        lastError: "Nombre maximum de tentatives atteint.",
      });
      failed++;
      continue;
    }

    const nextAttempt = entry.attemptCount + 1;

    try {
      updateQueueEntry(entry.id, {
        status: "retrying",
        attemptCount: nextAttempt,
        lastAttemptAt: new Date().toISOString(),
      });

      await executeMutation(entry.procedurePath, entry.input);
      removeFromQueue(entry.id);
      flushed++;
    } catch (error: unknown) {
      if (isAuthStopError(error)) {
        updateQueueEntry(entry.id, { status: "pending" });
        authExpired = true;
        break;
      }

      if (nextAttempt >= MAX_RETRIES) {
        updateQueueEntry(entry.id, {
          status: "failed",
          lastError: "Erreur de synchronisation.",
          attemptCount: nextAttempt,
        });
        failed++;
      } else {
        updateQueueEntry(entry.id, {
          status: "pending",
          lastError: "Erreur réseau.",
          attemptCount: nextAttempt,
        });
      }

      const delay = getRetryDelay(Math.max(0, nextAttempt - 1));
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  return { flushed, failed, authExpired };
}
