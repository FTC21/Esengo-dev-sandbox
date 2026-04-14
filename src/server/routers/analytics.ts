import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { EntityType, RecordStatus, SignalStatus } from "@/generated/prisma/client";
import { PermissionHandle } from "@/shared/constants/permissions";
import { computeDTI } from "@/server/dq/dti-engine";
import { DQ_MONITORS } from "@/server/dq/monitors";
import type { DataTrustIndexPayload } from "@/shared/types/data-quality";
import { getLastRefresh, TIMEFRAME_INTERVALS, wrapFeedPayload } from "@/server/utils/feed-helper";
import { createTRPCRouter, departmentScopedProcedure, protectedProcedure } from "@/server/trpc/init";

type ScopeLevel = "team" | "department";

interface DashboardScope {
  level: ScopeLevel;
  scopeColumn: "team_id" | "department_id";
  scopeValue: string | null;
}

const timeframeSchema = z.enum(["day", "week", "month", "quarter"]);

function resolveDashboardScope(ctx: {
  permissions: string[];
  departmentId: string | null;
  teamId: string | null;
}): DashboardScope {
  if (ctx.permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS)) {
    return {
      level: "department",
      scopeColumn: "department_id",
      scopeValue: ctx.departmentId,
    };
  }

  return {
    level: "team",
    scopeColumn: "team_id",
    scopeValue: ctx.teamId,
  };
}

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  if (typeof value === "bigint") return Number(value);
  return Number(value ?? 0);
}

function extractWithTrend(
  rows: Array<{ kpi_handle: string; kpi_value: unknown; event_date: string }>,
): Record<string, { value: number; previous: number | null; date: string }> {
  const map: Record<string, { value: number; previous: number | null; date: string }> = {};

  for (const row of rows) {
    const handle = row.kpi_handle;
    if (!map[handle]) {
      map[handle] = {
        value: toNumber(row.kpi_value),
        previous: null,
        date: row.event_date,
      };
    } else if (map[handle].previous === null) {
      map[handle].previous = toNumber(row.kpi_value);
    }
  }

  return map;
}

type KpiUnionRow = { kpi_handle: string; kpi_value: unknown; event_date: string };

type PrismaQueryRaw = {
  $queryRawUnsafe: <T>(query: string, ...values: unknown[]) => Promise<T>;
};

async function queryRawOrEmpty<T>(
  prisma: PrismaQueryRaw,
  sql: string,
  ...values: unknown[]
): Promise<T[]> {
  try {
    return await prisma.$queryRawUnsafe<T[]>(sql, ...values);
  } catch {
    return [];
  }
}

const VALID_KPI_HANDLES = [
  "kpi_task_completion_rate",
  "kpi_task_volume",
  "kpi_blocked_time_ratio",
  "kpi_attendance_rate",
  "kpi_sla_compliance_rate",
  "kpi_rework_rate",
  "kpi_first_pass_yield",
  "kpi_qualification_rate",
  "kpi_win_rate",
  "kpi_pipeline_velocity",
  "kpi_ingestion_latency",
  "kpi_incident_rate",
  "kpi_mttr",
  "kpi_reopen_rate",
  "kpi_avg_deal_value",
  "kpi_cost_per_task",
  "kpi_total_cost_of_risk",
  "kpi_utilization_rate",
  "kpi_net_execution_ratio",
  "kpi_avg_cycle_time",
] as const;

export const analyticsRouter = createTRPCRouter({
  getManagerSummary: protectedProcedure
    .input(
      z.object({
        timeframe: timeframeSchema.default("week"),
      }),
    )
    .query(async ({ ctx, input }) => {
      const scope = resolveDashboardScope({
        permissions: ctx.permissions,
        departmentId: ctx.departmentId,
        teamId: ctx.teamId,
      });
      const interval = TIMEFRAME_INTERVALS[input.timeframe];

      const compositesSql = `
        (SELECT 'kpi_operational_health_score' AS kpi_handle, kpi_value, event_date FROM analytics.mv_operational_health_score_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_total_cost_of_risk', kpi_value, event_date FROM analytics.mv_total_cost_of_risk_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_risk_exposure_index', kpi_value, event_date FROM analytics.mv_risk_exposure_index_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_data_integrity_score', kpi_value, event_date FROM analytics.mv_data_integrity_score_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_execution_health_index', kpi_value, event_date FROM analytics.mv_execution_health_index_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_data_trust_index', kpi_value, event_date FROM analytics.mv_data_trust_index_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
      `;
      const composites = await queryRawOrEmpty<KpiUnionRow>(
        ctx.prisma,
        compositesSql,
        ctx.organizationId,
        interval,
      );

      const atomicKpisSql = `
        (SELECT 'kpi_task_completion_rate' AS kpi_handle, kpi_value, event_date FROM analytics.mv_task_completion_rate_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_task_volume', kpi_value, event_date FROM analytics.mv_task_volume_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_blocked_time_ratio', kpi_value, event_date FROM analytics.mv_blocked_time_ratio_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_attendance_rate', kpi_value, event_date FROM analytics.mv_attendance_rate_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_sla_compliance_rate', kpi_value, event_date FROM analytics.mv_sla_compliance_rate_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_qualification_rate', kpi_value, event_date FROM analytics.mv_qualification_rate_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_win_rate', kpi_value, event_date FROM analytics.mv_win_rate_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_pipeline_velocity', kpi_value, event_date FROM analytics.mv_pipeline_velocity_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_ingestion_latency', kpi_value, event_date FROM analytics.mv_ingestion_latency_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_incident_rate', kpi_value, event_date FROM analytics.mv_incident_rate_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
        UNION ALL
        (SELECT 'kpi_mttr', kpi_value, event_date FROM analytics.mv_mttr_org WHERE organization_id = $1 AND event_date >= CURRENT_DATE - $2::INTERVAL ORDER BY event_date DESC LIMIT 2)
      `;
      const atomicKpis = await queryRawOrEmpty<KpiUnionRow>(
        ctx.prisma,
        atomicKpisSql,
        ctx.organizationId,
        interval,
      );

      const benchmarks = await queryRawOrEmpty<{
        kpi_handle: string;
        target_value: unknown;
        target_value_int: unknown;
        normalization_dir: string;
      }>(
        ctx.prisma,
        `
        SELECT DISTINCT ON (kpi_handle)
               kpi_handle, target_value, target_value_int, normalization_dir
        FROM analytics.kpi_benchmarks
        WHERE organization_id = $1
           OR organization_id = '00000000-0000-0000-0000-000000000000'
        ORDER BY kpi_handle, CASE WHEN organization_id = $1 THEN 0 ELSE 1 END
      `,
        ctx.organizationId,
      );

      const signals = await ctx.prisma.signal.findMany({
        where: {
          organizationId: ctx.organizationId,
          status: { in: [SignalStatus.open, SignalStatus.acknowledged] },
          isActive: true,
          recordStatus: RecordStatus.active,
        },
        orderBy: [{ severityLevel: "desc" }, { evaluatedAt: "desc" }],
        take: 10,
      });

      const lastRefresh = await getLastRefresh(ctx.prisma);

      return wrapFeedPayload(
        {
          composites: extractWithTrend(composites),
          atomicKpis: extractWithTrend(atomicKpis),
          benchmarks,
          signals,
          scope,
        },
        "feed_manager_summary",
        "high",
        lastRefresh,
      );
    }),

  getManagerDrilldown: protectedProcedure
    .input(
      z.object({
        kpiHandle: z.string().min(1),
        timeframe: timeframeSchema.default("week"),
      }),
    )
    .query(async ({ ctx, input }) => {
      if (!VALID_KPI_HANDLES.includes(input.kpiHandle as (typeof VALID_KPI_HANDLES)[number])) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Handle KPI invalide.",
        });
      }

      const mvSuffix = input.kpiHandle.replace("kpi_", "");
      const mvTable = `analytics.mv_${mvSuffix}_org`;
      const interval = TIMEFRAME_INTERVALS[input.timeframe];

      const timeseries = await queryRawOrEmpty<{ kpi_value: unknown; event_date: string }>(
        ctx.prisma,
        `
        SELECT kpi_value, event_date
        FROM ${mvTable}
        WHERE organization_id = $1
          AND event_date >= CURRENT_DATE - $2::INTERVAL
        ORDER BY event_date ASC
      `,
        ctx.organizationId,
        interval,
      );

      const benchmark = await queryRawOrEmpty<{
        target_value: unknown;
        target_value_int: unknown;
        normalization_dir: string;
      }>(
        ctx.prisma,
        `
        SELECT DISTINCT ON (kpi_handle)
               target_value, target_value_int, normalization_dir
        FROM analytics.kpi_benchmarks
        WHERE kpi_handle = $1
          AND (organization_id = $2 OR organization_id = '00000000-0000-0000-0000-000000000000')
        ORDER BY kpi_handle, CASE WHEN organization_id = $2 THEN 0 ELSE 1 END
      `,
        input.kpiHandle,
        ctx.organizationId,
      );

      const signals = await ctx.prisma.signal.findMany({
        where: {
          organizationId: ctx.organizationId,
          kpiHandle: input.kpiHandle,
          status: { in: [SignalStatus.open, SignalStatus.acknowledged] },
          isActive: true,
          recordStatus: RecordStatus.active,
        },
        orderBy: { evaluatedAt: "desc" },
        take: 5,
      });

      const lastRefresh = await getLastRefresh(ctx.prisma);

      return wrapFeedPayload(
        { timeseries, benchmark: benchmark[0] ?? null, signals },
        "feed_manager_operational_detail",
        "critical",
        lastRefresh,
      );
    }),

  getManagerSignals: protectedProcedure
    .input(
      z.object({
        status: z.enum(["open", "acknowledged", "investigating", "resolved"]).optional(),
        limit: z.number().min(1).max(100).default(20),
        cursor: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const isActiveFilter = input.status === "resolved" ? false : true;

      const signals = await ctx.prisma.signal.findMany({
        where: {
          organizationId: ctx.organizationId,
          isActive: isActiveFilter,
          recordStatus: RecordStatus.active,
          ...(input.status ? { status: input.status } : {}),
        },
        orderBy: [{ severityLevel: "desc" }, { evaluatedAt: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      });

      const hasMore = signals.length > input.limit;
      const items = hasMore ? signals.slice(0, input.limit) : signals;
      const lastRefresh = await getLastRefresh(ctx.prisma);

      return wrapFeedPayload(
        { items, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null },
        "feed_manager_signal_exceptions",
        "critical",
        lastRefresh,
      );
    }),

  getAlertPriorityQueue: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(50).default(10),
      }),
    )
    .query(async ({ ctx, input }) => {
      const alerts = await ctx.prisma.signal.findMany({
        where: {
          organizationId: ctx.organizationId,
          isActive: true,
          recordStatus: RecordStatus.active,
          status: { in: [SignalStatus.open, SignalStatus.acknowledged] },
        },
        orderBy: [{ severityLevel: "desc" }, { evaluatedAt: "desc" }],
        take: input.limit,
      });

      const lastRefresh = await getLastRefresh(ctx.prisma);
      return wrapFeedPayload(alerts, "feed_alert_priority_queue", "critical", lastRefresh);
    }),

  getSignalById: protectedProcedure
    .input(
      z.object({
        id: z.string().min(1),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.signal.findFirst({
        where: {
          id: input.id,
          organizationId: ctx.organizationId,
          recordStatus: RecordStatus.active,
        },
      })),

  getReportingTrust: protectedProcedure.query(async ({ ctx }) => {
    const lastRefresh = await getLastRefresh(ctx.prisma);
    const lastRefreshMs = lastRefresh ? new Date(lastRefresh).getTime() : Date.now();
    const ageMinutes = Math.max(0, Math.round((Date.now() - lastRefreshMs) / 60_000));

    const systemSignalCount = await ctx.prisma.signal.count({
      where: {
        organizationId: ctx.organizationId,
        isActive: true,
        recordStatus: RecordStatus.active,
        status: SignalStatus.open,
        kpiHandle: { startsWith: "system_" },
      },
    });

    const dtiResult = await computeDTI({
      organizationId: ctx.organizationId,
      evaluationDate: new Date(),
      lookbackWindow: "24h",
    });

    const monitors = DQ_MONITORS.map((monitor) => {
      const res = dtiResult.monitorResults.find((item) => item.monitorHandle === monitor.handle);
      return {
        handle: monitor.handle,
        labelFr: monitor.labelFr,
        dimension: monitor.dimension,
        score: res?.score ?? 0,
        trend: dtiResult.trend,
        evaluatedAt: res?.evaluatedAt?.toISOString() ?? new Date().toISOString(),
      };
    });

    const alerts: DataTrustIndexPayload["alerts"] = [];
    if (dtiResult.overall < 40) {
      alerts.push({
        signalHandle: "signal_dti_critical",
        severity: "critical",
        messageFr: `Indice de confiance critique: ${dtiResult.overall.toFixed(1)}%. Donnees non fiables.`,
        triggeredAt: new Date().toISOString(),
      });
    } else if (dtiResult.overall < 60) {
      alerts.push({
        signalHandle: "signal_dti_degraded",
        severity: "high",
        messageFr: `Indice de confiance degrade: ${dtiResult.overall.toFixed(1)}%. Verifiez la qualite des donnees.`,
        triggeredAt: new Date().toISOString(),
      });
    }

    const trustState: "green" | "amber" | "red" =
      dtiResult.overall < 40 ? "red" : dtiResult.overall < 60 ? "amber" : "green";
    const now = new Date().toISOString();
    return wrapFeedPayload(
      {
        trustState,
        ageMinutes,
        systemSignalCount,
        dti: {
          overall: dtiResult.overall,
          validation: dtiResult.validation,
          freshness: dtiResult.freshness,
          completeness: dtiResult.completeness,
          consistency: dtiResult.consistency,
          trend: dtiResult.trend,
          evaluatedAt: now,
        },
        monitors,
        alerts,
      },
      "feed_reporting_trust",
      "high",
      now,
    );
  }),

  refreshDTI: protectedProcedure.mutation(async ({ ctx }) => {
    if (!ctx.permissions?.includes(PermissionHandle.MANAGE_ORGANIZATION)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Acces reserve aux administrateurs (L4+).",
      });
    }

    const dtiResult = await computeDTI({
      organizationId: ctx.organizationId,
      evaluationDate: new Date(),
      lookbackWindow: "24h",
    });

    await ctx.prisma.$executeRawUnsafe(
      `INSERT INTO public.dq_trust_index (
        organization_id, overall_score, validation_score, freshness_score,
        completeness_score, consistency_score, trend, evaluated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      ctx.organizationId,
      dtiResult.overall,
      dtiResult.validation,
      dtiResult.freshness,
      dtiResult.completeness,
      dtiResult.consistency,
      dtiResult.trend,
    );

    return { persisted: true, overall: dtiResult.overall };
  }),

  getEntityTimeline: protectedProcedure
    .input(
      z.object({
        entityId: z.string().min(1),
        entityType: z.enum(["task", "incident", "lead", "opportunity"]),
        limit: z.number().min(1).max(100).default(30),
        afterDate: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const since = input.afterDate
        ? new Date(input.afterDate)
        : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

      const events = await ctx.prisma.operationalEvent.findMany({
        where: {
          organizationId: ctx.organizationId,
          entityId: input.entityId,
          entityType: input.entityType as EntityType,
          eventDate: { gte: since },
          recordStatus: RecordStatus.active,
        },
        orderBy: { createdAt: "desc" },
        take: input.limit,
        select: {
          id: true,
          eventHandle: true,
          createdAt: true,
          createdByUserId: true,
          payload: true,
        },
      });

      return events;
    }),

  listDepartmentTasks: departmentScopedProcedure
    .input(
      z.object({
        departmentId: z.string().min(1),
        status: z.string().optional(),
        cursor: z.string().optional(),
        limit: z.number().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.task.findMany({
        where: {
          organizationId: ctx.organizationId,
          departmentId: input.departmentId,
          ...(input.status ? { status: input.status } : {}),
        },
        take: input.limit,
        orderBy: { createdAt: "desc" },
      })),

  listDepartmentIncidents: departmentScopedProcedure
    .input(
      z.object({
        departmentId: z.string().min(1),
        limit: z.number().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.incident.findMany({
        where: {
          organizationId: ctx.organizationId,
          departmentId: input.departmentId,
        },
        take: input.limit,
        orderBy: { createdAt: "desc" },
      })),

  listDepartmentLeads: departmentScopedProcedure
    .input(
      z.object({
        departmentId: z.string().min(1),
        limit: z.number().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.lead.findMany({
        where: {
          organizationId: ctx.organizationId,
          departmentId: input.departmentId,
        },
        take: input.limit,
        orderBy: { createdAt: "desc" },
      })),

  listDepartmentOpportunities: departmentScopedProcedure
    .input(
      z.object({
        departmentId: z.string().min(1),
        limit: z.number().min(1).max(50).default(20),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.opportunity.findMany({
        where: {
          organizationId: ctx.organizationId,
          departmentId: input.departmentId,
        },
        take: input.limit,
        orderBy: { createdAt: "desc" },
      })),
});
