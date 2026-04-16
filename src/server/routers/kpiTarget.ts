import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { KpiTarget } from "@/generated/prisma/client";
import type { prisma } from "@/lib/prisma";
import { applySession } from "@/lib/prisma-rls";
import { PermissionHandle } from "@/shared/constants/permissions";
import {
  TARGET_SOURCE_PRIORITY,
  type TargetSource,
} from "@/shared/constants/kpi-targets";
import { kpiTargetUpsertSchema } from "@/shared/schemas/kpi-target.schema";
import {
  createTRPCRouter,
  enterpriseScopedProcedure,
  protectedProcedure,
} from "@/server/trpc/init";

const SYSTEM_DEFAULT_ORG_ID = "00000000-0000-0000-0000-000000000000";

export const kpiTargetRouter = createTRPCRouter({
  list: enterpriseScopedProcedure.query(async ({ ctx }) => {
    return ctx.prisma.kpiTarget.findMany({
      where: {
        organizationId: ctx.organizationId,
        isActive: true,
        validTo: null,
      },
      orderBy: { kpiHandle: "asc" },
    });
  }),

  getByKpi: enterpriseScopedProcedure
    .input(z.object({ kpiHandle: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      return getEffectiveTarget(ctx.prisma, ctx.organizationId, input.kpiHandle);
    }),

  upsert: protectedProcedure
    .input(kpiTargetUpsertSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.permissions.includes(PermissionHandle.MANAGE_MONITORING_THRESHOLDS)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Droits de gestion des seuils requis.",
        });
      }

      const now = new Date();

      const target = await ctx.prisma.$transaction(async (tx) => {
        await applySession(tx, ctx.userId, ctx.organizationId);
        await tx.kpiTarget.updateMany({
          where: {
            organizationId: ctx.organizationId,
            kpiHandle: input.kpiHandle,
            targetSource: input.targetSource,
            scopeLevel: "organization",
            validTo: null,
            isActive: true,
          },
          data: { validTo: now },
        });

        return tx.kpiTarget.create({
          data: {
            organizationId: ctx.organizationId,
            kpiHandle: input.kpiHandle,
            targetValue: input.targetValue,
            targetValueInt: input.targetValueInt,
            thresholdType: input.thresholdType,
            warningThreshold: input.warningThreshold,
            breachThreshold: input.breachThreshold,
            criticalThreshold: input.criticalThreshold,
            warningLow: input.warningLow,
            warningHigh: input.warningHigh,
            breachLow: input.breachLow,
            breachHigh: input.breachHigh,
            toleranceBandPct: input.toleranceBandPct,
            targetSource: input.targetSource,
            benchmarkType: input.benchmarkType,
            benchmarkSource: input.benchmarkSource,
            adaptability: input.adaptability,
            normalizationDir: input.normalizationDir,
            recalibrationFreq: null,
            scopeLevel: "organization",
            validFrom: now,
            createdByUserId: ctx.userId,
          },
        });
      });

      await materializeTarget(ctx.prisma, ctx.organizationId, input);

      return target;
    }),
});

async function getEffectiveTarget(
  prismaClient: typeof prisma,
  organizationId: string,
  kpiHandle: string,
  asOfDate?: Date,
) {
  const refDate = asOfDate ?? new Date();

  const candidates = await prismaClient.kpiTarget.findMany({
    where: {
      organizationId,
      kpiHandle,
      scopeLevel: "organization",
      isActive: true,
      validFrom: { lte: refDate },
      OR: [{ validTo: null }, { validTo: { gt: refDate } }],
    },
  });

  if (candidates.length > 0) {
    return sortByPriority(candidates)[0] ?? null;
  }

  const defaults = await prismaClient.kpiTarget.findMany({
    where: {
      organizationId: SYSTEM_DEFAULT_ORG_ID,
      kpiHandle,
      scopeLevel: "organization",
      isActive: true,
      validFrom: { lte: refDate },
      OR: [{ validTo: null }, { validTo: { gt: refDate } }],
    },
  });

  if (defaults.length === 0) {
    return null;
  }

  return sortByPriority(defaults)[0] ?? null;
}

function sortByPriority(candidates: KpiTarget[]) {
  return [...candidates].sort((a, b) => {
    const pa = TARGET_SOURCE_PRIORITY[a.targetSource as TargetSource] ?? 99;
    const pb = TARGET_SOURCE_PRIORITY[b.targetSource as TargetSource] ?? 99;
    if (pa !== pb) {
      return pa - pb;
    }
    return b.updatedAt.getTime() - a.updatedAt.getTime();
  });
}

async function materializeTarget(
  prismaClient: typeof prisma,
  organizationId: string,
  input: z.infer<typeof kpiTargetUpsertSchema>,
) {
  await prismaClient.$executeRawUnsafe(
    `
      INSERT INTO analytics.kpi_benchmarks
        (organization_id, kpi_handle, target_value, target_value_int, benchmark_source, is_inverse, last_updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      ON CONFLICT (organization_id, kpi_handle)
      DO UPDATE SET
        target_value = EXCLUDED.target_value,
        target_value_int = EXCLUDED.target_value_int,
        benchmark_source = EXCLUDED.benchmark_source,
        is_inverse = EXCLUDED.is_inverse,
        last_updated_at = NOW()
    `,
    organizationId,
    input.kpiHandle,
    input.targetValue ?? null,
    input.targetValueInt ?? null,
    input.targetSource,
    input.normalizationDir === "inverse",
  );

  if (input.breachThreshold == null) {
    return;
  }

  await prismaClient.$executeRawUnsafe(
    `
      INSERT INTO analytics.kpi_thresholds
        (organization_id, kpi_handle, threshold_type, threshold_value, signal_handle, severity_level, eval_frequency, is_active)
      SELECT
        $1,
        kpi_handle,
        threshold_type,
        $2,
        signal_handle,
        severity_level,
        eval_frequency,
        true
      FROM analytics.kpi_thresholds
      WHERE organization_id = $3
        AND kpi_handle = $4
      ON CONFLICT (organization_id, kpi_handle, threshold_type)
      DO UPDATE SET
        threshold_value = EXCLUDED.threshold_value,
        updated_at = NOW()
    `,
    organizationId,
    input.breachThreshold,
    SYSTEM_DEFAULT_ORG_ID,
    input.kpiHandle,
  );
}
