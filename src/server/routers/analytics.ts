import { z } from "zod";
import { RecordStatus, SignalStatus } from "@/generated/prisma/client";
import { PermissionHandle } from "@/shared/constants/permissions";
import {
  createTRPCRouter,
  departmentScopedProcedure,
  protectedProcedure,
} from "@/server/trpc/init";

type ScopeLevel = "team" | "department";

interface DashboardScope {
  level: ScopeLevel;
  scopeColumn: "team_id" | "department_id";
  scopeValue: string | null;
}

const timeframeSchema = z.enum(["day", "week", "month", "quarter"]);

const TIMEFRAME_INTERVALS: Record<z.infer<typeof timeframeSchema>, string> = {
  day: "1 day",
  week: "7 days",
  month: "30 days",
  quarter: "90 days",
};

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

      const heartbeat = await queryRawOrEmpty<{ last_refreshed: string | null }>(
        ctx.prisma,
        `
        SELECT MAX(refreshed_at) AS last_refreshed
        FROM analytics.refresh_log
        WHERE status = 'success'
      `,
      );

      return {
        composites: extractWithTrend(composites),
        atomicKpis: extractWithTrend(atomicKpis),
        benchmarks,
        signals,
        scope,
        lastRefreshedAt: heartbeat[0]?.last_refreshed ?? null,
      };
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
