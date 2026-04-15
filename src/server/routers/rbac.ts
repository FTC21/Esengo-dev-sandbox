import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { assignRoleToUser, revokeRoleFromUser } from "@/server/rbac/assign-role";
import { SOD_RULES, checkSoDViolations } from "@/server/rbac/sod-enforcement";
import { PERMISSION } from "@/shared/constants/permissions";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

function assertAdminPermission(permissions: string[]): void {
  if (!permissions.includes(PERMISSION.MANAGE_PERMISSIONS)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Acces reserve aux administrateurs systeme.",
    });
  }
}

export const rbacRouter = createTRPCRouter({
  assignRole: protectedProcedure
    .input(
      z.object({
        targetUserId: z.string().min(1),
        roleId: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assignRoleToUser(ctx.prisma, {
        targetUserId: input.targetUserId,
        roleId: input.roleId,
        adminUserId: ctx.userId,
        organizationId: ctx.organizationId,
        adminPermissions: ctx.permissions ?? [],
      });

      return { success: true };
    }),

  revokeRole: protectedProcedure
    .input(
      z.object({
        targetUserId: z.string().min(1),
        roleId: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await revokeRoleFromUser(ctx.prisma, {
        targetUserId: input.targetUserId,
        roleId: input.roleId,
        adminUserId: ctx.userId,
        organizationId: ctx.organizationId,
        adminPermissions: ctx.permissions ?? [],
      });

      return { success: true };
    }),

  getMyPermissions: protectedProcedure.query(({ ctx }) => {
    return {
      userId: ctx.userId,
      permissions: ctx.permissions ?? [],
    };
  }),

  listRoles: protectedProcedure.query(async ({ ctx }) => {
    assertAdminPermission(ctx.permissions ?? []);
    return ctx.prisma.role.findMany({
      where: { isActive: true },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
      orderBy: { handle: "asc" },
    });
  }),

  getUserRoles: protectedProcedure
    .input(z.object({ targetUserId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      assertAdminPermission(ctx.permissions ?? []);

      const user = await ctx.prisma.user.findFirst({
        where: { id: input.targetUserId, organizationId: ctx.organizationId },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      });

      if (!user) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Utilisateur introuvable dans votre organisation.",
        });
      }

      return {
        userId: user.id,
        role: user.role,
      };
    }),

  checkSoD: protectedProcedure
    .input(
      z.object({
        targetUserId: z.string().min(1),
        roleId: z.string().min(1),
      }),
    )
    .query(async ({ ctx, input }) => {
      assertAdminPermission(ctx.permissions ?? []);

      const targetUser = await ctx.prisma.user.findFirst({
        where: { id: input.targetUserId, organizationId: ctx.organizationId },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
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

      const proposedRole = await ctx.prisma.role.findFirst({
        where: { id: input.roleId, isActive: true },
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      });

      if (!proposedRole) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Role cible introuvable ou inactif.",
        });
      }

      const violations = checkSoDViolations(
        targetUser.role.rolePermissions.map((item) => item.permission.handle),
        proposedRole.rolePermissions.map((item) => item.permission.handle),
      );

      return {
        safe: violations.length === 0,
        violations,
      };
    }),

  getSoDRules: protectedProcedure.query(() => SOD_RULES),
});
