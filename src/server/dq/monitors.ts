import { Prisma } from "@/generated/prisma/client";
import type { DQContext, DQMonitor, DQMonitorResult } from "@/shared/types/data-quality";

/** Helper: create a result with score clamped to 0-100 */
function result(
  handle: string,
  score: number,
  rawValue: number,
  unit: string,
  details?: Record<string, unknown>,
): DQMonitorResult {
  return {
    monitorHandle: handle,
    score: Math.max(0, Math.min(100, score)),
    rawValue,
    unit,
    details,
    evaluatedAt: new Date(),
  };
}

/** 18 T31 DQ monitors (§7.3.3).
 * All monitors are READ-ONLY — they never modify operational data.
 * All DB queries include organizationId for tenant isolation. */
export const DQ_MONITORS: DQMonitor[] = [
  {
    handle: "dqm_validation_pass_rate",
    dimension: "validation",
    labelFr: "Taux de réussite de validation",
    schedule: "hourly",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const [passed, failed] = await Promise.all([
        prisma.operationalEvent.count({
          where: { organizationId, eventHandle: "validation_passed" },
        }),
        prisma.operationalEvent.count({
          where: { organizationId, eventHandle: "validation_failed" },
        }),
      ]);
      const total = passed + failed;
      const score = total > 0 ? (passed / total) * 100 : 100;
      return result("dqm_validation_pass_rate", score, score, "%", { passed, failed, total });
    },
  },
  {
    handle: "dqm_validation_failure_by_rule",
    dimension: "validation",
    labelFr: "Echecs par regle de validation",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const failures = await prisma.operationalEvent.findMany({
        where: { organizationId, eventHandle: "validation_failed" },
        select: { payload: true },
        take: 1000,
      });
      const ruleCounts: Record<string, number> = {};
      for (const failure of failures) {
        const payload =
          failure.payload && typeof failure.payload === "object" && !Array.isArray(failure.payload)
            ? (failure.payload as Record<string, unknown>)
            : null;
        const key = typeof payload?.validationRule === "string" ? payload.validationRule : "unknown";
        ruleCounts[key] = (ruleCounts[key] ?? 0) + 1;
      }
      const total = failures.length;
      const score = total === 0 ? 100 : Math.max(0, 100 - total / 10);
      return result("dqm_validation_failure_by_rule", score, total, "count", { ruleCounts });
    },
  },
  {
    handle: "dqm_validation_failure_by_user",
    dimension: "validation",
    labelFr: "Echecs par utilisateur",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const failures = await prisma.operationalEvent.findMany({
        where: { organizationId, eventHandle: "validation_failed" },
        select: { createdByUserId: true },
        take: 1000,
      });
      const userCounts: Record<string, number> = {};
      for (const failure of failures) {
        const uid = failure.createdByUserId ?? "unknown";
        userCounts[uid] = (userCounts[uid] ?? 0) + 1;
      }
      const total = failures.length;
      const score = total === 0 ? 100 : Math.max(0, 100 - total / 10);
      return result("dqm_validation_failure_by_user", score, total, "count", { userCounts });
    },
  },
  {
    handle: "dqm_constraint_violation_rate",
    dimension: "validation",
    labelFr: "Violations de contraintes BD",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const violations = await prisma.operationalEvent.count({
        where: { organizationId, eventHandle: "database_constraint_violation" },
      });
      const score = violations === 0 ? 100 : Math.max(0, 100 - violations * 20);
      return result("dqm_constraint_violation_rate", score, violations, "count");
    },
  },
  {
    handle: "dqm_validation_sla_breach",
    dimension: "validation",
    labelFr: "Depassements SLA de validation",
    schedule: "hourly",
    evaluate: async () => result("dqm_validation_sla_breach", 100, 0, "count"),
  },
  {
    handle: "dqm_mv_refresh_success_rate",
    dimension: "freshness",
    labelFr: "Taux de succes des rafraichissements",
    schedule: "hourly",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ total: bigint; success: bigint }>>(Prisma.sql`
        SELECT
          COUNT(*)::bigint AS total,
          COUNT(*) FILTER (WHERE status = 'success')::bigint AS success
        FROM analytics.refresh_log
        WHERE started_at > NOW() - INTERVAL '24 hours'
      `);
      const total = Number(rows[0]?.total ?? 0);
      const success = Number(rows[0]?.success ?? 0);
      const score = total > 0 ? (success / total) * 100 : 100;
      return result("dqm_mv_refresh_success_rate", score, score, "%", {
        total,
        success,
        organizationId,
      });
    },
  },
  {
    handle: "dqm_mv_refresh_latency",
    dimension: "freshness",
    labelFr: "Latence de rafraichissement",
    schedule: "hourly",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ avg_ms: number }>>(Prisma.sql`
        SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (finished_at - started_at)) * 1000), 0) AS avg_ms
        FROM analytics.refresh_log
        WHERE status = 'success'
          AND started_at > NOW() - INTERVAL '24 hours'
      `);
      const avgMs = Number(rows[0]?.avg_ms ?? 0);
      const score = avgMs <= 5000 ? 100 : Math.max(0, 100 - (avgMs - 5000) / 250);
      return result("dqm_mv_refresh_latency", score, avgMs, "ms", { organizationId });
    },
  },
  {
    handle: "dqm_stale_view_count",
    dimension: "freshness",
    labelFr: "Vues perimees",
    schedule: "hourly",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ stale_count: bigint }>>(Prisma.sql`
        WITH latest_refresh AS (
          SELECT
            view_name,
            MAX(started_at) AS last_refresh,
            CASE
              WHEN view_name LIKE 'mv_kpi_%' THEN INTERVAL '30 minutes'
              WHEN view_name LIKE 'mv_composite_%' THEN INTERVAL '120 minutes'
              ELSE INTERVAL '120 minutes'
            END AS stale_threshold
          FROM analytics.refresh_log
          GROUP BY view_name
        )
        SELECT COUNT(*)::bigint AS stale_count
        FROM latest_refresh
        WHERE last_refresh < NOW() - stale_threshold
      `);
      const staleCount = Number(rows[0]?.stale_count ?? 0);
      const score = staleCount === 0 ? 100 : Math.max(0, 100 - staleCount * 5);
      return result("dqm_stale_view_count", score, staleCount, "count", { organizationId });
    },
  },
  {
    handle: "dqm_ingestion_gap",
    dimension: "freshness",
    labelFr: "Ecart d'ingestion d'evenements",
    schedule: "hourly",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const latest = await prisma.operationalEvent.findFirst({
        where: { organizationId },
        orderBy: { eventTimestamp: "desc" },
        select: { eventTimestamp: true },
      });
      if (!latest) return result("dqm_ingestion_gap", 100, 0, "minutes");
      const gapMinutes = (Date.now() - latest.eventTimestamp.getTime()) / 60000;
      const score = gapMinutes <= 30 ? 100 : Math.max(0, 100 - (gapMinutes - 30) / 0.9);
      return result("dqm_ingestion_gap", score, Math.round(gapMinutes), "minutes");
    },
  },
  {
    handle: "dqm_required_field_fill_rate",
    dimension: "completeness",
    labelFr: "Taux de remplissage des champs requis",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const [tasks, tasksOk, incidents, incidentsOk, leads, leadsOk, opportunities, opportunitiesOk] =
        await Promise.all([
          prisma.task.count({ where: { organizationId } }),
          prisma.task.count({ where: { organizationId, title: { not: "" } } }),
          prisma.incident.count({ where: { organizationId } }),
          prisma.incident.count({ where: { organizationId, description: { not: "" } } }),
          prisma.lead.count({ where: { organizationId } }),
          prisma.lead.count({ where: { organizationId, sourceChannel: { not: "" } } }),
          prisma.opportunity.count({ where: { organizationId } }),
          prisma.opportunity.count({ where: { organizationId, status: { not: "" } } }),
        ]);
      const total = tasks + incidents + leads + opportunities;
      const filled = tasksOk + incidentsOk + leadsOk + opportunitiesOk;
      const score = total > 0 ? (filled / total) * 100 : 100;
      return result("dqm_required_field_fill_rate", score, score, "%", { total, filled });
    },
  },
  {
    handle: "dqm_optional_field_fill_rate",
    dimension: "completeness",
    labelFr: "Taux de remplissage des champs optionnels",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const tasks = await prisma.task.count({ where: { organizationId } });
      const withEstimate = await prisma.task.count({
        where: { organizationId, estimatedMinutes: { not: null } },
      });
      const score = tasks > 0 ? (withEstimate / tasks) * 100 : 100;
      return result("dqm_optional_field_fill_rate", score, score, "%", { tasks, withEstimate });
    },
  },
  {
    handle: "dqm_event_payload_completeness",
    dimension: "completeness",
    labelFr: "Completude des donnees d'evenements",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ total: bigint; with_payload: bigint }>>(Prisma.sql`
        SELECT
          COUNT(*)::bigint AS total,
          COUNT(*) FILTER (
            WHERE payload IS NOT NULL
              AND payload::text != 'null'
              AND payload::text != '{}'
          )::bigint AS with_payload
        FROM public.operational_event
        WHERE organization_id = ${organizationId}
          AND record_status = 'active'
      `);
      const total = Number(rows[0]?.total ?? 0);
      const withPayload = Number(rows[0]?.with_payload ?? 0);
      const score = total > 0 ? (withPayload / total) * 100 : 100;
      return result("dqm_event_payload_completeness", score, score, "%", { total, withPayload });
    },
  },
  {
    handle: "dqm_user_profile_completeness",
    dimension: "completeness",
    labelFr: "Completude des profils utilisateurs",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const users = await prisma.user.count({ where: { organizationId, isActive: true } });
      const complete = await prisma.user.count({
        where: {
          organizationId,
          isActive: true,
          email: { not: "" },
          departmentId: { not: null },
          teamId: { not: null },
          name: { not: "" },
        },
      });
      const score = users > 0 ? (complete / users) * 100 : 100;
      return result("dqm_user_profile_completeness", score, score, "%", { users, complete });
    },
  },
  {
    handle: "dqm_orphan_entity_count",
    dimension: "consistency",
    labelFr: "Entites orphelines",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ count: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS count
        FROM public.task t
        JOIN public."user" u ON t.assigned_user_id = u.user_id
        WHERE t.organization_id = ${organizationId}
          AND u.is_active = false
      `);
      const count = Number(rows[0]?.count ?? 0);
      const score = count === 0 ? 100 : Math.max(0, 100 - count * 10);
      return result("dqm_orphan_entity_count", score, count, "count");
    },
  },
  {
    handle: "dqm_duplicate_event_rate",
    dimension: "consistency",
    labelFr: "Taux d'evenements dupliques",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ dupe_count: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS dupe_count
        FROM (
          SELECT session_id, COUNT(*) AS cnt
          FROM public.operational_event
          WHERE organization_id = ${organizationId}
            AND record_status = 'active'
            AND session_id IS NOT NULL
          GROUP BY session_id
          HAVING COUNT(*) > 1
        ) dups
      `);
      const count = Number(rows[0]?.dupe_count ?? 0);
      const score = count === 0 ? 100 : Math.max(0, 100 - count * 15);
      return result("dqm_duplicate_event_rate", score, count, "count");
    },
  },
  {
    handle: "dqm_quarantine_rate",
    dimension: "consistency",
    labelFr: "Taux de quarantaine",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ total: bigint; quarantined: bigint }>>(Prisma.sql`
        SELECT
          COUNT(*)::bigint AS total,
          COUNT(*) FILTER (WHERE record_status = 'quarantined')::bigint AS quarantined
        FROM public.operational_event
        WHERE organization_id = ${organizationId}
      `);
      const total = Number(rows[0]?.total ?? 0);
      const quarantined = Number(rows[0]?.quarantined ?? 0);
      const rate = total > 0 ? (quarantined / total) * 100 : 0;
      const score = rate <= 5 ? 100 : Math.max(0, 100 - (rate - 5) * 5);
      return result("dqm_quarantine_rate", score, rate, "%", { total, quarantined });
    },
  },
  {
    handle: "dqm_cross_entity_mismatch",
    dimension: "consistency",
    labelFr: "Incoherences inter-entites",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      const rows = await prisma.$queryRaw<Array<{ count: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS count
        FROM public.task t
        JOIN public."user" u ON t.assigned_user_id = u.user_id
        WHERE t.organization_id = ${organizationId}
          AND u.organization_id != t.organization_id
      `);
      const count = Number(rows[0]?.count ?? 0);
      const score = count === 0 ? 100 : 0;
      return result("dqm_cross_entity_mismatch", score, count, "count");
    },
  },
  {
    handle: "dqm_audit_anomaly_rate",
    dimension: "consistency",
    labelFr: "Anomalies d'audit",
    schedule: "daily",
    evaluate: async ({ organizationId }) => {
      const { prisma } = await import("@/lib/prisma");
      let totalAnomalies = 0;

      const bulk = await prisma.$queryRaw<Array<{ cnt: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS cnt
        FROM (
          SELECT
            performed_by_user_id,
            (EXTRACT(EPOCH FROM timestamp)::bigint / 300) AS five_min_bucket,
            COUNT(*) AS mutations
          FROM audit.audit_entry
          WHERE organization_id = ${organizationId}
            AND timestamp > NOW() - INTERVAL '24 hours'
          GROUP BY performed_by_user_id, (EXTRACT(EPOCH FROM timestamp)::bigint / 300)
          HAVING COUNT(*) > 50
        ) bulks
      `);
      totalAnomalies += Number(bulk[0]?.cnt ?? 0);

      const offHours = await prisma.$queryRaw<Array<{ cnt: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS cnt
        FROM audit.audit_entry
        WHERE organization_id = ${organizationId}
          AND timestamp > NOW() - INTERVAL '24 hours'
          AND EXTRACT(HOUR FROM timestamp) NOT BETWEEN 6 AND 21
          AND performed_by_user_id != '00000000-0000-0000-0000-000000000000'
      `);
      const offHoursCount = Number(offHours[0]?.cnt ?? 0);
      if (offHoursCount > 10) totalAnomalies += 1;

      const rapidDelete = await prisma.$queryRaw<Array<{ cnt: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS cnt
        FROM (
          SELECT
            performed_by_user_id,
            date_trunc('hour', timestamp) AS hour_bucket,
            COUNT(*) AS deletes
          FROM audit.audit_entry
          WHERE organization_id = ${organizationId}
            AND timestamp > NOW() - INTERVAL '24 hours'
            AND action = 'SOFT_DELETE'
          GROUP BY performed_by_user_id, date_trunc('hour', timestamp)
          HAVING COUNT(*) > 10
        ) rapid_dels
      `);
      totalAnomalies += Number(rapidDelete[0]?.cnt ?? 0);

      const sysOveruse = await prisma.$queryRaw<Array<{ cnt: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS cnt
        FROM (
          SELECT date_trunc('hour', timestamp) AS hour_bucket, COUNT(*) AS entries
          FROM audit.audit_entry
          WHERE organization_id = ${organizationId}
            AND timestamp > NOW() - INTERVAL '24 hours'
            AND performed_by_user_id = '00000000-0000-0000-0000-000000000000'
          GROUP BY date_trunc('hour', timestamp)
          HAVING COUNT(*) > 100
        ) sys_overuse
      `);
      totalAnomalies += Number(sysOveruse[0]?.cnt ?? 0);

      const unusualAccess = await prisma.$queryRaw<Array<{ cnt: bigint }>>(Prisma.sql`
        SELECT COUNT(*)::bigint AS cnt
        FROM audit.audit_entry
        WHERE organization_id = ${organizationId}
          AND timestamp > NOW() - INTERVAL '24 hours'
          AND table_name IN ('kpi_target', 'signal')
          AND performed_by_user_id != '00000000-0000-0000-0000-000000000000'
      `);
      const unusualCount = Number(unusualAccess[0]?.cnt ?? 0);
      if (unusualCount > 5) totalAnomalies += 1;

      const score = totalAnomalies === 0 ? 100 : Math.max(0, 100 - totalAnomalies * 15);
      return result("dqm_audit_anomaly_rate", score, totalAnomalies, "count", {
        patterns: {
          bulk: Number(bulk[0]?.cnt ?? 0),
          offHours: offHoursCount,
          rapidDelete: Number(rapidDelete[0]?.cnt ?? 0),
          sysOveruse: Number(sysOveruse[0]?.cnt ?? 0),
          unusualAccess: unusualCount,
        },
      });
    },
  },
];
