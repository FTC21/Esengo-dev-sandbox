import type { PrismaClient } from "@/generated/prisma/client";
import { calculateRetryDelay, DEFAULT_RETRY_POLICY } from "./retry-policy";
import { quarantineEvent } from "./retry-queue";

const MAX_BATCH_SIZE = 50;
type RetryWorkerDbClient = Pick<PrismaClient, "$queryRaw" | "$executeRaw">;

/** Process the retry queue (§7.5.4).
 *  Called by pg_cron every 60 seconds (Phase 4).
 *  Runs as privileged service role — sets per-event session
 *  context for RLS + audit attribution.
 *
 *  INFRASTRUCTURE NOTE: This worker is documented but NOT
 *  auto-scheduled by this prompt. pg_cron activation is a
 *  Phase 4 infrastructure task. The worker can be called
 *  manually for testing. */
export async function processRetryQueue(
  db: RetryWorkerDbClient,
  ingestFn: (
    eventData: Record<string, unknown>,
    ctx: { userId: string; organizationId: string },
  ) => Promise<void>,
): Promise<{ processed: number; quarantined: number }> {
  let processed = 0;
  let quarantinedCount = 0;

  const ready = await db.$queryRaw<
    Array<{
      id: number;
      organization_id: string;
      actor_user_id: string;
      event_data: Record<string, unknown>;
      failure_type: "transient" | "constraint" | "system" | "timeout";
      attempt_number: number;
      max_attempts: number;
      first_failed_at: Date;
    }>
  >`
    SELECT * FROM public.event_retry_queue
    WHERE next_retry_at <= NOW()
      AND attempt_number < max_attempts
    ORDER BY next_retry_at ASC
    LIMIT ${MAX_BATCH_SIZE}
  `;

  for (const entry of ready) {
    try {
      await db.$executeRaw`
        SELECT set_config('app.current_organization_id',
          ${entry.organization_id}::text, true)
      `;

      await ingestFn(entry.event_data, {
        userId: entry.actor_user_id,
        organizationId: entry.organization_id,
      });

      await db.$executeRaw`
        DELETE FROM public.event_retry_queue WHERE id = ${entry.id}
      `;
      processed++;
    } catch (error) {
      const nextAttempt = entry.attempt_number + 1;
      const windowExpired =
        Date.now() - new Date(entry.first_failed_at).getTime() >
        DEFAULT_RETRY_POLICY.maxRetryWindowMs;

      if (nextAttempt >= entry.max_attempts || windowExpired) {
        await quarantineEvent(db, {
          organizationId: entry.organization_id,
          eventData: entry.event_data,
          eventHandle: String(entry.event_data?.eventHandle ?? "unknown"),
          failureReason: String(error),
          failureType: entry.failure_type,
          evidenceSnapshot: {
            lastError: String(error),
            totalAttempts: nextAttempt,
            retryHistory: entry,
          },
          totalAttempts: nextAttempt,
          firstFailedAt: new Date(entry.first_failed_at),
        });

        await db.$executeRaw`
          DELETE FROM public.event_retry_queue WHERE id = ${entry.id}
        `;
        quarantinedCount++;
      } else {
        const nextDelay = calculateRetryDelay(nextAttempt);
        await db.$executeRaw`
          UPDATE public.event_retry_queue
          SET attempt_number = ${nextAttempt},
              last_failed_at = NOW(),
              next_retry_at = ${new Date(Date.now() + nextDelay)},
              failure_reason = ${String(error)}
          WHERE id = ${entry.id}
        `;
      }
    }
  }

  return { processed, quarantined: quarantinedCount };
}
