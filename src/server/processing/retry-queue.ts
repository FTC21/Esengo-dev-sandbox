import type { PrismaClient } from "@/generated/prisma/client";
import type { FailureType } from "@/shared/types/processing";
import { calculateRetryDelay, DEFAULT_RETRY_POLICY } from "./retry-policy";

type RetryQueueDbClient = Pick<PrismaClient, "$executeRaw">;

/** Enqueue a failed event for retry (§7.5.4). */
export async function enqueueForRetry(
  db: RetryQueueDbClient,
  params: {
    organizationId: string;
    actorUserId: string;
    eventData: Record<string, unknown>;
    processingState: string;
    failureReason: string;
    failureType: FailureType;
  },
): Promise<void> {
  const now = new Date();
  const delay = calculateRetryDelay(1);

  await db.$executeRaw`
    INSERT INTO public.event_retry_queue (
      organization_id, actor_user_id, event_data, processing_state,
      failure_reason, failure_type,
      attempt_number, max_attempts,
      next_retry_at, first_failed_at, last_failed_at
    ) VALUES (
      ${params.organizationId},
      ${params.actorUserId},
      ${JSON.stringify(params.eventData)}::jsonb,
      ${params.processingState},
      ${params.failureReason},
      ${params.failureType},
      1, ${DEFAULT_RETRY_POLICY.maxRetries},
      ${new Date(now.getTime() + delay)},
      ${now}, ${now}
    )
  `;
}

/** Quarantine an event after max retries (§7.5.5). */
export async function quarantineEvent(
  db: RetryQueueDbClient,
  params: {
    organizationId: string;
    eventData: Record<string, unknown>;
    eventHandle: string;
    failureReason: string;
    failureType: FailureType;
    evidenceSnapshot?: Record<string, unknown>;
    totalAttempts: number;
    firstFailedAt: Date;
  },
): Promise<void> {
  await db.$executeRaw`
    INSERT INTO public.event_quarantine_log (
      organization_id, event_data, event_handle,
      failure_reason, failure_type, evidence_snapshot,
      total_attempts, first_failed_at
    ) VALUES (
      ${params.organizationId},
      ${JSON.stringify(params.eventData)}::jsonb,
      ${params.eventHandle},
      ${params.failureReason},
      ${params.failureType},
      ${params.evidenceSnapshot
        ? JSON.stringify(params.evidenceSnapshot)
        : null}::jsonb,
      ${params.totalAttempts},
      ${params.firstFailedAt}
    )
  `;

  try {
    await db.$executeRaw`
      SELECT audit.append_audit_entry(
        'event_quarantine',
        ${params.eventHandle},
        'CREATE',
        ${JSON.stringify({
          failureReason: { before: null, after: params.failureReason },
          totalAttempts: { before: null, after: params.totalAttempts },
        })}::jsonb
      )
    `;
  } catch (error) {
    console.error("[PROCESSING] Failed to audit quarantine:", error);
  }
}
