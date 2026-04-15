import type {
  BatchResult,
  EventProcessingResult,
} from "@/shared/types/processing";
import { processWithLease } from "./lease-guard";

interface EventInput {
  submissionToken: string;
  [key: string]: unknown;
}

interface ProcessingContext {
  userId: string;
  organizationId: string;
}

/** Process a batch of offline-synced events (§7.5.8).
 *  Each event processes independently — one failure does NOT
 *  block others. Failed events enter the retry queue individually.
 *  Idempotency via submissionToken (§3.5).
 *
 *  LEASE CONTRACT: Each event is wrapped in a 30s processWithLease
 *  guard. The signal is available for responsive cancellation
 *  inside ingestFn if it supports AbortSignal checking. */
export async function processBatch(
  events: EventInput[],
  ctx: ProcessingContext,
  ingestFn: (
    event: EventInput,
    ctx: ProcessingContext,
    signal?: AbortSignal,
  ) => Promise<void>,
): Promise<BatchResult> {
  const results: EventProcessingResult[] = [];

  for (const event of events) {
    try {
      await processWithLease(async (signal) => {
        await ingestFn(event, ctx, signal);
      });
      results.push({
        eventId: event.submissionToken,
        status: "completed",
      });
    } catch (error) {
      results.push({
        eventId: event.submissionToken,
        status: "failed",
        error: String(error),
      });
    }
  }

  return {
    total: events.length,
    succeeded: results.filter((result) => result.status === "completed").length,
    failed: results.filter((result) => result.status === "failed").length,
    results,
  };
}
