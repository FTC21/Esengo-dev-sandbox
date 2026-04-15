import { TRPCError } from "@trpc/server";
import { prisma } from "@/lib/prisma";
import { PERMISSION } from "@/shared/constants/permissions";
import { checkSoDViolations } from "@/server/rbac/sod-enforcement";
import { invalidatePermissionCache } from "@/server/rbac/permission-cache";

export async function assignRoleToUser(
  prismaClient: typeof prisma,
  params: {
    targetUserId: string;
    roleId: string;
    adminUserId: string;
    organizationId: string;
    adminPermissions: string[];
  },
): Promise<void> {
  if (!params.adminPermissions.includes(PERMISSION.MANAGE_PERMISSIONS)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Permission insuffisante pour gerer les roles.",
    });
  }

  const targetUser = await prismaClient.user.findFirst({
    where: { id: params.targetUserId, organizationId: params.organizationId },
    include: {
      role: {
        include: {
          rolePermissions: { include: { permission: true } },
        },
      },
    },
  });

  if (!targetUser) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Utilisateur introuvable dans votre organisation.",
    });
  }

  const newRole = await prismaClient.role.findFirst({
    where: { id: params.roleId, isActive: true },
    include: {
      rolePermissions: { include: { permission: true } },
    },
  });

  if (!newRole) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Role introuvable ou inactif.",
    });
  }

  const currentHandles = targetUser.role.rolePermissions.map((item) => item.permission.handle);
  const newHandles = newRole.rolePermissions.map((item) => item.permission.handle);
  const violations = checkSoDViolations(currentHandles, newHandles);

  if (violations.length > 0) {
    try {
      await prismaClient.$executeRaw`
        SELECT audit.append_audit_entry(
          'permission_change',
          ${params.targetUserId},
          'CREATE',
          ${JSON.stringify({
            eventType: { before: null, after: "SOD_VIOLATION" },
            attemptedRoleId: { before: null, after: params.roleId },
            violationRule: { before: null, after: violations[0].ruleId },
            description: { before: null, after: violations[0].descriptionFr },
          })}::jsonb
        )
      `;
    } catch {
      // Non-blocking: session variables are not yet wired for all contexts.
    }

    throw new TRPCError({
      code: "FORBIDDEN",
      message: `Attribution impossible : ${violations[0].descriptionFr}`,
      cause: { type: "SOD_VIOLATION", violations },
    });
  }

  await prismaClient.user.update({
    where: { id: targetUser.id },
    data: { roleId: params.roleId },
  });

  invalidatePermissionCache(params.targetUserId, params.organizationId);

  try {
    await prismaClient.$executeRaw`
      SELECT audit.append_audit_entry(
        'permission_change',
        ${params.targetUserId},
        'CREATE',
        ${JSON.stringify({
          eventType: { before: null, after: "ROLE_ASSIGNED" },
          roleId: { before: targetUser.roleId, after: params.roleId },
          assignedBy: { before: null, after: params.adminUserId },
        })}::jsonb
      )
    `;
  } catch {
    // Non-blocking: session variables are not yet wired for all contexts.
  }
}

export async function revokeRoleFromUser(
  prismaClient: typeof prisma,
  params: {
    targetUserId: string;
    roleId: string;
    adminUserId: string;
    organizationId: string;
    adminPermissions: string[];
  },
): Promise<void> {
  if (!params.adminPermissions.includes(PERMISSION.MANAGE_PERMISSIONS)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Permission insuffisante pour gerer les roles.",
    });
  }

  const targetUser = await prismaClient.user.findFirst({
    where: { id: params.targetUserId, organizationId: params.organizationId },
    include: { role: true },
  });

  if (!targetUser || targetUser.roleId !== params.roleId) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Attribution de role introuvable.",
    });
  }

  const workerRole = await prismaClient.role.findFirst({
    where: { handle: "role_worker", isActive: true },
  });

  if (!workerRole) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Role de repli introuvable pour la revocation.",
    });
  }

  if (targetUser.roleId === workerRole.id) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Impossible de revoquer le role de base.",
    });
  }

  await prismaClient.user.update({
    where: { id: targetUser.id },
    data: { roleId: workerRole.id },
  });

  try {
    await prismaClient.$executeRaw`
      SELECT audit.append_audit_entry(
        'permission_change',
        ${params.targetUserId},
        'CREATE',
        ${JSON.stringify({
          eventType: { before: null, after: "ROLE_REVOKED" },
          roleId: { before: params.roleId, after: workerRole.id },
          revokedBy: { before: null, after: params.adminUserId },
        })}::jsonb
      )
    `;
  } catch {
    // Non-blocking: session variables are not yet wired for all contexts.
  }

  invalidatePermissionCache(params.targetUserId, params.organizationId);
}
