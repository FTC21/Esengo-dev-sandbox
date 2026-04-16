import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { enqueueForRetry } from "@/server/processing/retry-queue";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";
import { PermissionHandle } from "@/shared/constants/permissions";

export const processingRouter = createTRPCRouter({
  getRetryStats: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.permissions?.includes(PermissionHandle.TRIGGER_WORKFLOW_TRANSITION)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Accès non autorisé — permission insuffisante",
      });
    }

    const [retryDepth, quarantineDepth, deadLetterCount] = await Promise.all([
      ctx.prisma
        .$queryRaw<[{ count: bigint }]>`
          SELECT COUNT(*)::bigint AS count FROM public.event_retry_queue
          WHERE organization_id = ${ctx.organizationId}
        `
        .then((rows) => Number(rows[0]?.count ?? 0)),
      ctx.prisma
        .$queryRaw<[{ count: bigint }]>`
          SELECT COUNT(*)::bigint AS count FROM public.event_quarantine_log
          WHERE organization_id = ${ctx.organizationId}
            AND resolution IS NULL
        `
        .then((rows) => Number(rows[0]?.count ?? 0)),
      ctx.prisma
        .$queryRaw<[{ count: bigint }]>`
          SELECT COUNT(*)::bigint AS count FROM public.event_quarantine_log
          WHERE organization_id = ${ctx.organizationId}
            AND resolution = 'dead_letter'
        `
        .then((rows) => Number(rows[0]?.count ?? 0)),
    ]);

    return { retryDepth, quarantineDepth, deadLetterCount };
  }),

  listQuarantined: protectedProcedure
    .input(
      z.object({
        resolution: z
          .enum(["pending", "released", "deleted", "corrected", "dead_letter"])
          .optional(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      }),
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.permissions?.includes(PermissionHandle.TRIGGER_WORKFLOW_TRANSITION)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès non autorisé — permission insuffisante",
        });
      }

      let entries: unknown[];
      if (input.resolution === "pending") {
        entries = await ctx.prisma.$queryRaw<unknown[]>`
          SELECT * FROM public.event_quarantine_log
          WHERE organization_id = ${ctx.organizationId}
            AND resolution IS NULL
          ORDER BY quarantined_at DESC
          LIMIT ${input.limit + 1} OFFSET ${input.offset}
        `;
      } else if (input.resolution) {
        entries = await ctx.prisma.$queryRaw<unknown[]>`
          SELECT * FROM public.event_quarantine_log
          WHERE organization_id = ${ctx.organizationId}
            AND resolution = ${input.resolution}
          ORDER BY quarantined_at DESC
          LIMIT ${input.limit + 1} OFFSET ${input.offset}
        `;
      } else {
        entries = await ctx.prisma.$queryRaw<unknown[]>`
          SELECT * FROM public.event_quarantine_log
          WHERE organization_id = ${ctx.organizationId}
          ORDER BY quarantined_at DESC
          LIMIT ${input.limit + 1} OFFSET ${input.offset}
        `;
      }

      const hasMore = entries.length > input.limit;
      const items = hasMore ? entries.slice(0, input.limit) : entries;

      return {
        items,
        nextOffset: hasMore ? input.offset + input.limit : null,
      };
    }),

  resolveQuarantine: protectedProcedure
    .input(
      z.object({
        quarantineId: z.number(),
        resolution: z.enum(["released", "deleted", "corrected"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.permissions?.includes(PermissionHandle.TRIGGER_WORKFLOW_TRANSITION)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès non autorisé — permission insuffisante",
        });
      }

      const entries = await ctx.prisma.$queryRaw<
        Array<{
          id: number;
          organization_id: string;
          event_data: Record<string, unknown>;
        }>
      >`
        SELECT * FROM public.event_quarantine_log
        WHERE id = ${input.quarantineId}
          AND organization_id = ${ctx.organizationId}
          AND resolution IS NULL
        LIMIT 1
      `;

      if (entries.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Entree de quarantaine introuvable ou deja resolue.",
        });
      }

      const entry = entries[0];

      if (input.resolution === "released") {
        await enqueueForRetry(ctx.prisma, {
          organizationId: entry.organization_id,
          actorUserId: ctx.userId,
          eventData: entry.event_data,
          processingState: "retry_pending",
          failureReason: `Released from quarantine by ${ctx.userId}`,
          failureType: "system",
        });
      }

      await ctx.prisma.$executeRaw`
        UPDATE public.event_quarantine_log
        SET resolution = ${input.resolution},
            reviewed_at = NOW(),
            reviewed_by = ${ctx.userId}
        WHERE id = ${input.quarantineId}
          AND organization_id = ${ctx.organizationId}
          AND resolution IS NULL
      `;

      try {
        await ctx.prisma.$executeRaw`
          SELECT audit.append_audit_entry(
            'event_quarantine',
            ${String(input.quarantineId)},
            'UPDATE',
            ${JSON.stringify({
              resolution: { before: null, after: input.resolution },
              reviewedBy: { before: null, after: ctx.userId },
            })}::jsonb
          )
        `;
      } catch {
        // Audit failure is non-blocking for quarantine resolution.
      }

      return { success: true, resolution: input.resolution };
    }),

  triggerRetryWorker: protectedProcedure.mutation(async ({ ctx }) => {
    if (!ctx.permissions?.includes(PermissionHandle.TRIGGER_WORKFLOW_TRANSITION)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Accès non autorisé — permission insuffisante",
      });
    }

    const ready = await ctx.prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*)::bigint AS count FROM public.event_retry_queue
      WHERE organization_id = ${ctx.organizationId}
        AND next_retry_at <= NOW()
        AND attempt_number < max_attempts
    `;

    const expired = await ctx.prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*)::bigint AS count FROM public.event_retry_queue
      WHERE organization_id = ${ctx.organizationId}
        AND (attempt_number >= max_attempts
          OR first_failed_at < NOW() - INTERVAL '30 minutes')
    `;

    return {
      readyForRetry: Number(ready[0]?.count ?? 0),
      expiredPendingQuarantine: Number(expired[0]?.count ?? 0),
      mode: "dry_run" as const,
    };
  }),
});
