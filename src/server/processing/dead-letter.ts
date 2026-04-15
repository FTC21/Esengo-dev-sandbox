import type { PrismaClient } from "@/generated/prisma/client";

type DeadLetterDbClient = Pick<PrismaClient, "$executeRaw">;

/** Promote unresolved quarantine entries to dead letter after 30 days.
 *  Called by pg_cron daily at 02:00 UTC (Phase 4).
 *
 *  INFRASTRUCTURE NOTE: This function is documented but NOT
 *  auto-scheduled. pg_cron activation is Phase 4. */
export async function promoteToDeadLetter(db: DeadLetterDbClient): Promise<number> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const result = await db.$executeRaw`
    UPDATE public.event_quarantine_log
    SET resolution = 'dead_letter'
    WHERE resolution IS NULL
      AND quarantined_at < ${thirtyDaysAgo}
  `;

  return Number(result);
}

/** Purge dead letter entries older than 12 months (§7.5.6 retention).
 *  Called by pg_cron weekly (Phase 4).
 *  Permanently deletes — no soft-delete for compliance-expired data.
 *
 *  INFRASTRUCTURE NOTE: Documented but NOT auto-scheduled. */
export async function purgeExpiredDeadLetters(db: DeadLetterDbClient): Promise<number> {
  const twelveMonthsAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);

  const result = await db.$executeRaw`
    DELETE FROM public.event_quarantine_log
    WHERE resolution = 'dead_letter'
      AND quarantined_at < ${twelveMonthsAgo}
  `;

  return Number(result);
}
