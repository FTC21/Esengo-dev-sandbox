import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { AuditAction, ChangedFields } from "@/shared/types/audit";

const SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000000";

export async function createAuditEntry(
  db: PrismaClient,
  params: {
    tableName: string;
    recordId: string;
    action: AuditAction;
    changedFields: ChangedFields | null;
    organizationId: string | null;
    performedByUserId: string | null;
  },
): Promise<void> {
  if (!params.organizationId) return;

  try {
    await db.auditEntry.create({
      data: {
        tableName: params.tableName,
        recordId: params.recordId,
        action: params.action,
        changedFields: (params.changedFields ?? undefined) as Prisma.InputJsonValue | undefined,
        organizationId: params.organizationId,
        performedByUserId: params.performedByUserId ?? SYSTEM_USER_ID,
      },
    });
  } catch (error) {
    console.error("[AUDIT] Failed to write audit entry:", error);
  }
}
