import type { prisma as extendedPrismaClient } from "@/lib/prisma";

type ProbeContext = { userId: string; organizationId: string };

/** Detect cross-tenant data probing attempts (WB3 §8.5 / P24).
 * Returns null to callers even when the target exists in another tenant.
 * The global existence check runs on failure path only.
 */
export async function findByIdWithProbeDetection<T>(
  prisma: typeof extendedPrismaClient,
  model: string,
  id: string,
  ctx: ProbeContext,
): Promise<T | null> {
  const prismaModel = (prisma as Record<string, any>)[model];
  if (!prismaModel?.findUnique) {
    return null;
  }

  const result = await prismaModel.findUnique({ where: { id } });
  if (result) {
    return result as T;
  }

  let existsGlobally = false;
  try {
    const existsResult = await prisma.$queryRaw<{ exists: boolean }[]>`
      SELECT admin.check_record_exists(${model}, ${id}) AS "exists"
    `;
    existsGlobally = existsResult[0]?.exists ?? false;
  } catch {
    // The function is optional in MVP until Phase 4+ integration.
    return null;
  }

  if (existsGlobally) {
    try {
      await prisma.$executeRaw`
        SELECT audit.append_audit_entry(
          'auth_event',
          ${ctx.userId},
          'CREATE',
          ${JSON.stringify({
            eventType: { before: null, after: "SEC_PROBE_ATTEMPT" },
            targetModel: { before: null, after: model },
            targetId: { before: null, after: id },
            probeOrgId: { before: null, after: ctx.organizationId },
          })}::jsonb
        )
      `;
    } catch {
      // Probe logging must not break caller contract.
      console.error("[PROBE] Failed to log probe attempt");
    }
  }

  return null;
}
