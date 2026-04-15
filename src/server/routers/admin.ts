import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { assignRoleToUser, revokeRoleFromUser } from "@/server/rbac/assign-role";
import { invalidatePermissionCache } from "@/server/rbac/permission-cache";
import { PERMISSION } from "@/shared/constants/permissions";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

const PLATFORM_ORG_ID = "cmo018d15003xqwubki1a7oks";

function assertManagePermissions(permissions: string[] | undefined): void {
  if (!permissions?.includes(PERMISSION.MANAGE_PERMISSIONS)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Acces reserve aux administrateurs systeme.",
    });
  }
}

function assertManageRefData(permissions: string[] | undefined): void {
  if (!permissions?.includes(PERMISSION.MANAGE_REFERENCE_DATA)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Acces reserve aux gestionnaires de donnees de reference.",
    });
  }
}

function assertPlatformScope(organizationId: string): void {
  if (organizationId !== PLATFORM_ORG_ID) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Operation reservee a la plateforme BIS.",
    });
  }
}

const createOrganizationSchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1),
  rccm: z.string().optional(),
  countryId: z.string().min(1),
  currencyId: z.string().min(1),
  tier: z.enum(["starter", "professional", "enterprise"]).default("starter"),
});

const updateOrganizationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).optional(),
  slug: z.string().min(1).optional(),
  rccm: z.string().optional(),
  tier: z.enum(["starter", "professional", "enterprise"]).optional(),
  isActive: z.boolean().optional(),
});

const createDepartmentSchema = z.object({
  name: z.string().min(1),
  departmentTypeId: z.string().min(1),
});

const createTeamSchema = z.object({
  name: z.string().min(1),
  departmentId: z.string().min(1),
});

const createUserSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1),
  departmentId: z.string().optional(),
  teamId: z.string().optional(),
  roleId: z.string().min(1),
});

export const adminRouter = createTRPCRouter({
  createOrganization: protectedProcedure
    .input(createOrganizationSchema)
    .mutation(async ({ ctx, input }) => {
      assertManagePermissions(ctx.permissions);
      assertPlatformScope(ctx.organizationId);

      const organization = await ctx.prisma.organization.create({
        data: {
          name: input.name,
          slug: input.slug,
          rccm: input.rccm,
          countryId: input.countryId,
          currencyId: input.currencyId,
          tier: input.tier,
          isActive: true,
        },
      });

      return { id: organization.id, name: organization.name, slug: organization.slug };
    }),

  updateOrganization: protectedProcedure
    .input(updateOrganizationSchema)
    .mutation(async ({ ctx, input }) => {
      assertManagePermissions(ctx.permissions);

      if (input.id !== ctx.organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Vous ne pouvez modifier que votre propre organisation.",
        });
      }

      const { id, ...data } = input;

      if (data.tier) {
        const users = await ctx.prisma.user.findMany({
          where: { organizationId: id },
          select: { id: true },
        });

        for (const user of users) {
          invalidatePermissionCache(user.id, id);
        }
      }

      return ctx.prisma.organization.update({
        where: { id },
        data,
      });
    }),

  deactivateOrganization: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      assertManagePermissions(ctx.permissions);

      if (input.id !== ctx.organizationId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Vous ne pouvez desactiver que votre propre organisation.",
        });
      }

      return ctx.prisma.organization.update({
        where: { id: input.id },
        data: { isActive: false },
      });
    }),

  createDepartment: protectedProcedure
    .input(createDepartmentSchema)
    .mutation(async ({ ctx, input }) => {
      assertManageRefData(ctx.permissions);

      return ctx.prisma.department.create({
        data: {
          name: input.name,
          departmentTypeId: input.departmentTypeId,
          organizationId: ctx.organizationId,
          isActive: true,
        },
      });
    }),

  updateDepartment: protectedProcedure
    .input(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).optional(),
        departmentTypeId: z.string().min(1).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      assertManageRefData(ctx.permissions);
      const { id, ...data } = input;
      const department = await ctx.prisma.department.findFirstOrThrow({
        where: { id, organizationId: ctx.organizationId },
      });

      return ctx.prisma.department.update({
        where: { id: department.id },
        data,
      });
    }),

  createTeam: protectedProcedure
    .input(createTeamSchema)
    .mutation(async ({ ctx, input }) => {
      assertManageRefData(ctx.permissions);

      await ctx.prisma.department.findFirstOrThrow({
        where: { id: input.departmentId, organizationId: ctx.organizationId },
      });

      return ctx.prisma.team.create({
        data: {
          name: input.name,
          departmentId: input.departmentId,
          organizationId: ctx.organizationId,
          isActive: true,
        },
      });
    }),

  updateTeam: protectedProcedure
    .input(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).optional(),
        departmentId: z.string().min(1).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      assertManageRefData(ctx.permissions);
      const { id, ...data } = input;
      const team = await ctx.prisma.team.findFirstOrThrow({
        where: { id, organizationId: ctx.organizationId },
      });

      if (data.departmentId) {
        await ctx.prisma.department.findFirstOrThrow({
          where: { id: data.departmentId, organizationId: ctx.organizationId },
        });
      }

      return ctx.prisma.team.update({
        where: { id: team.id },
        data,
      });
    }),

  createUser: protectedProcedure
    .input(createUserSchema)
    .mutation(async ({ ctx, input }) => {
      assertManagePermissions(ctx.permissions);

      if (input.departmentId) {
        await ctx.prisma.department.findFirstOrThrow({
          where: { id: input.departmentId, organizationId: ctx.organizationId },
        });
      }

      if (input.teamId) {
        await ctx.prisma.team.findFirstOrThrow({
          where: { id: input.teamId, organizationId: ctx.organizationId },
        });
      }

      const user = await ctx.prisma.user.create({
        data: {
          id: input.id,
          email: input.email,
          name: input.name,
          roleId: input.roleId,
          organizationId: ctx.organizationId,
          departmentId: input.departmentId ?? undefined,
          teamId: input.teamId ?? undefined,
          isActive: true,
        },
      });

      await assignRoleToUser(ctx.prisma, {
        targetUserId: user.id,
        roleId: input.roleId,
        adminUserId: ctx.userId,
        organizationId: ctx.organizationId,
        adminPermissions: ctx.permissions ?? [],
      });

      return user;
    }),

  updateUser: protectedProcedure
    .input(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).optional(),
        departmentId: z.string().optional(),
        teamId: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      assertManagePermissions(ctx.permissions);
      const { id, ...data } = input;
      const user = await ctx.prisma.user.findFirstOrThrow({
        where: { id, organizationId: ctx.organizationId },
      });

      if (data.departmentId) {
        await ctx.prisma.department.findFirstOrThrow({
          where: { id: data.departmentId, organizationId: ctx.organizationId },
        });
      }

      if (data.teamId) {
        await ctx.prisma.team.findFirstOrThrow({
          where: { id: data.teamId, organizationId: ctx.organizationId },
        });
      }

      return ctx.prisma.user.update({
        where: { id: user.id },
        data,
      });
    }),

  deactivateUser: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      assertManagePermissions(ctx.permissions);
      const user = await ctx.prisma.user.findFirstOrThrow({
        where: { id: input.id, organizationId: ctx.organizationId },
      });

      invalidatePermissionCache(user.id, ctx.organizationId);

      return ctx.prisma.user.update({
        where: { id: user.id },
        data: { isActive: false },
      });
    }),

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
});
