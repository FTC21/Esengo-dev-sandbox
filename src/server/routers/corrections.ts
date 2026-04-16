import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { executeCorrection } from "@/server/corrections/execute";
import { ERROR_RULES } from "@/server/corrections/error-rules";
import { PermissionHandle } from "@/shared/constants/permissions";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

const correctionStatusSchema = z.enum(["flagged", "approved", "verified", "rejected"]);

export const correctionRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        status: correctionStatusSchema.optional(),
        entityType: z.string().optional(),
        errorRuleHandle: z.string().optional(),
        limit: z.number().min(1).max(100).default(50),
        cursor: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès non autorisé — permission insuffisante",
        });
      }

      const entries = await ctx.prisma.correctionRequest.findMany({
        where: {
          organizationId: ctx.organizationId,
          isActive: true,
          ...(input.status ? { status: input.status } : {}),
          ...(input.entityType ? { entityType: input.entityType } : {}),
          ...(input.errorRuleHandle ? { errorRuleHandle: input.errorRuleHandle } : {}),
        },
        orderBy: [{ flaggedAt: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      });

      const hasMore = entries.length > input.limit;
      const items = hasMore ? entries.slice(0, input.limit) : entries;

      return {
        items,
        nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
      };
    }),

  reportError: protectedProcedure
    .input(
      z.object({
        entityType: z.enum(["task", "incident", "lead", "opportunity", "user", "operationalEvent", "kpiTarget"]),
        recordId: z.string().min(1),
        reportDescription: z.string().min(1).max(500),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.correctionRequest.create({
        data: {
          organizationId: ctx.organizationId,
          entityType: input.entityType,
          recordId: input.recordId,
          errorRuleHandle: null,
          detectedBy: "user_report",
          corrections: [],
          status: "flagged",
          reportedByUserId: ctx.userId,
          reportDescription: input.reportDescription,
        },
      });
    }),

  approve: protectedProcedure
    .input(
      z.object({
        requestId: z.string().min(1),
        corrections: z
          .array(
            z.object({
              fieldName: z.string().min(1),
              previousValue: z.unknown(),
              correctedValue: z.unknown(),
              reasonFr: z.string().trim().min(1),
            }),
          )
          .min(1),
        errorRuleHandle: z.string().min(1).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès non autorisé — permission insuffisante",
        });
      }

      const request = await ctx.prisma.correctionRequest.findFirstOrThrow({
        where: { id: input.requestId, organizationId: ctx.organizationId, isActive: true },
      });

      try {
        const { getCorrectionDelegate } = await import("@/server/corrections/adapters");
        const delegate = getCorrectionDelegate(ctx.prisma as never, request.entityType);
        const entity = delegate
          ? await (delegate as any).findFirst({
              where: { id: request.recordId, organizationId: ctx.organizationId },
              select: { createdByUserId: true },
            })
          : null;

        if (entity?.createdByUserId === ctx.userId) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Vous ne pouvez pas approuver une correction sur un enregistrement que vous avez cree.",
          });
        }
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
      }

      if (request.detectedBy === "user_report" && !input.errorRuleHandle) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Classification T33 requise pour les signalements utilisateur.",
        });
      }

      return ctx.prisma.correctionRequest.update({
        where: { id: input.requestId },
        data: {
          status: "approved",
          corrections: input.corrections as Prisma.InputJsonValue,
          ...(input.errorRuleHandle ? { errorRuleHandle: input.errorRuleHandle } : {}),
          reviewedByUserId: ctx.userId,
          reviewedAt: new Date(),
        },
      });
    }),

  reject: protectedProcedure
    .input(
      z.object({
        requestId: z.string().min(1),
        rejectionReason: z.string().trim().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès non autorisé — permission insuffisante",
        });
      }

      await ctx.prisma.correctionRequest.findFirstOrThrow({
        where: { id: input.requestId, organizationId: ctx.organizationId, isActive: true },
      });

      return ctx.prisma.correctionRequest.update({
        where: { id: input.requestId },
        data: {
          status: "rejected",
          rejectionReason: input.rejectionReason,
          reviewedByUserId: ctx.userId,
          reviewedAt: new Date(),
        },
      });
    }),

  execute: protectedProcedure
    .input(z.object({ requestId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Accès non autorisé — permission insuffisante",
        });
      }

      await executeCorrection(ctx.prisma, input.requestId, {
        userId: ctx.userId,
        organizationId: ctx.organizationId,
      });

      return { success: true };
    }),

  stats: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Accès non autorisé — permission insuffisante",
      });
    }

    const [pending, correctedThisWeek, topRules] = await Promise.all([
      ctx.prisma.correctionRequest.count({
        where: {
          organizationId: ctx.organizationId,
          status: "flagged",
          isActive: true,
        },
      }),
      ctx.prisma.correctionRequest.count({
        where: {
          organizationId: ctx.organizationId,
          status: "verified",
          isActive: true,
          correctedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      }),
      ctx.prisma.correctionRequest.groupBy({
        by: ["errorRuleHandle"],
        where: {
          organizationId: ctx.organizationId,
          isActive: true,
          errorRuleHandle: { not: null },
        },
        _count: {
          _all: true,
        },
        orderBy: { _count: { errorRuleHandle: "desc" } },
        take: 5,
      }),
    ]);

    return {
      pending,
      correctedThisWeek,
      topRules: topRules.map((rule) => ({
        handle: rule.errorRuleHandle,
        labelFr:
          ERROR_RULES.find((entry) => entry.handle === rule.errorRuleHandle)?.labelFr ?? rule.errorRuleHandle,
        count: rule._count._all,
      })),
    };
  }),

  getErrorRules: protectedProcedure.query(({ ctx }) => {
    if (!ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Accès non autorisé — permission insuffisante",
      });
    }
    return ERROR_RULES;
  }),
});
