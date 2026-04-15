import { prisma } from "@/lib/prisma";

export async function emitTenantActivation(
  db: typeof prisma,
  params: {
    organizationId: string;
    organizationName: string;
    planTier: string;
    userId: string;
  },
): Promise<void> {
  try {
    await db.$executeRaw`
      SELECT audit.append_audit_entry(
        'tenant_activation',
        ${params.userId},
        'CREATE',
        ${JSON.stringify({
          eventType: { before: null, after: "SYS_TENANT_ACTIVATION" },
          organizationId: { before: null, after: params.organizationId },
          organizationName: { before: null, after: params.organizationName },
          planTier: { before: null, after: params.planTier },
          sectorHandle: { before: null, after: "real_estate" },
        })}::jsonb
      )
    `;
  } catch {
    console.error("[ACTIVATION] Failed to emit SYS_TENANT_ACTIVATION");
  }
}
