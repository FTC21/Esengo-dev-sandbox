import { prisma } from "@/lib/prisma";

export async function auditAccessDenial(
  prismaClient: typeof prisma,
  params: {
    performedByUserId: string;
    organizationId: string;
    requiredPermission: string;
    userPermissions: string[];
    procedureName: string;
  },
): Promise<void> {
  try {
    await prismaClient.$executeRaw`
      SELECT audit.append_audit_entry(
        'auth_event',
        ${params.performedByUserId},
        'CREATE',
        ${JSON.stringify({
          eventType: { before: null, after: "ACCESS_DENIED" },
          requiredPermission: { before: null, after: params.requiredPermission },
          procedureName: { before: null, after: params.procedureName },
          userPermissionCount: { before: null, after: params.userPermissions.length },
          organizationId: { before: null, after: params.organizationId },
        })}::jsonb
      )
    `;
  } catch (error) {
    // Session variables for append_audit_entry are not yet wired everywhere.
    console.error("[RBAC] Failed to audit access denial:", error);
  }
}
