import { Prisma } from "@/generated/prisma/client";
import { DQ_MONITORS } from "@/server/dq/monitors";
import type { DQContext, DQMonitorResult, DQTrend } from "@/shared/types/data-quality";

const DIMENSION_WEIGHTS = {
  validation: 0.4,
  freshness: 0.25,
  completeness: 0.2,
  consistency: 0.15,
} as const;

export async function computeDTI(ctx: DQContext): Promise<{
  overall: number;
  validation: number;
  freshness: number;
  completeness: number;
  consistency: number;
  trend: DQTrend;
  monitorResults: DQMonitorResult[];
}> {
  const monitorResults: DQMonitorResult[] = [];
  for (const monitor of DQ_MONITORS) {
    try {
      const res = await monitor.evaluate(ctx);
      monitorResults.push(res);
    } catch (error) {
      console.error(`[DQ] Monitor ${monitor.handle} failed`, error);
      monitorResults.push({
        monitorHandle: monitor.handle,
        score: 0,
        rawValue: 0,
        unit: "error",
        evaluatedAt: new Date(),
      });
    }
  }

  const validation = avgByDimension(monitorResults, "validation");
  const freshness = avgByDimension(monitorResults, "freshness");
  const completeness = avgByDimension(monitorResults, "completeness");
  const consistency = avgByDimension(monitorResults, "consistency");

  const overall =
    validation * DIMENSION_WEIGHTS.validation +
    freshness * DIMENSION_WEIGHTS.freshness +
    completeness * DIMENSION_WEIGHTS.completeness +
    consistency * DIMENSION_WEIGHTS.consistency;

  const trend = await computeTrend(ctx.organizationId, overall);

  return {
    overall: Math.round(overall * 100) / 100,
    validation,
    freshness,
    completeness,
    consistency,
    trend,
    monitorResults,
  };
}

function avgByDimension(results: DQMonitorResult[], dimension: "validation" | "freshness" | "completeness" | "consistency"): number {
  const monitorHandles = DQ_MONITORS.filter((monitor) => monitor.dimension === dimension).map(
    (monitor) => monitor.handle,
  );
  const scores = monitorHandles.map((handle) => {
    const match = results.find((result) => result.monitorHandle === handle);
    return match?.score ?? 0;
  });
  return scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 100;
}

async function computeTrend(organizationId: string, currentDTI: number): Promise<DQTrend> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.$queryRaw<Array<{ avg_score: number }>>(Prisma.sql`
      SELECT COALESCE(AVG(overall_score), ${currentDTI}) AS avg_score
      FROM public.dq_trust_index
      WHERE organization_id = ${organizationId}
        AND evaluated_at > NOW() - INTERVAL '7 days'
    `);
    const avg = Number(rows[0]?.avg_score ?? currentDTI);
    if (currentDTI > avg + 2) return "improving";
    if (currentDTI < avg - 2) return "declining";
    return "stable";
  } catch {
    return "stable";
  }
}
