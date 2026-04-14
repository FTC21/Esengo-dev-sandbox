import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { prisma } from "@/lib/prisma";
import { PermissionHandle } from "@/shared/constants/permissions";
import { formatZodError } from "@/shared/utils/french-errors";

// Context creation — runs on every tRPC request
export async function createTRPCContext() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return {
    prisma,
    supabase,
    user,
    // These will be populated by the protected procedure middleware
    userId: user?.id ?? null,
    organizationId: (user?.user_metadata?.organization_id as string) ?? null,
    role: (user?.user_metadata?.role as string) ?? null,
  };
}

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;

// Initialize tRPC
const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    const translatedIssues =
      error.cause instanceof ZodError
        ? error.cause.issues.map((issue) => ({
            path: issue.path.map(String),
            code: issue.code,
            message: formatZodError(
              String(issue.path[issue.path.length - 1] ?? ""),
              issue.code,
              issue.message,
            ),
          }))
        : null;

    return {
      ...shape,
      message:
        translatedIssues && translatedIssues.length > 0
          ? translatedIssues.map((e) => e.message).join(". ")
          : shape.message,
      data: {
        ...shape.data,
        zodError: translatedIssues,
      },
    };
  },
});

// Public procedure — no auth required (e.g., health check)
export const publicProcedure = t.procedure;

// Protected procedure — requires authenticated user with tenant context
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user || !ctx.userId) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Vous devez être connecté pour effectuer cette action.",
    });
  }

  if (!ctx.organizationId) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Aucune organisation associée à votre compte.",
    });
  }

  // Load permissions from database based on user's role
  const userRecord = await ctx.prisma.user.findUnique({
    where: { id: ctx.userId },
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

  const permissions =
    userRecord?.role?.rolePermissions?.map((rp) => rp.permission.handle) ?? [];

  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId,
      organizationId: ctx.organizationId,
      role: ctx.role,
      permissions,
      departmentId: userRecord?.departmentId ?? null,
      teamId: userRecord?.teamId ?? null,
    },
  });
});

// ── teamScopedProcedure ──
// Requires: perm_view_team_records
// Used by: listTeamTasks, listTeamIncidents, listTeamLeads, listTeamOpportunities
// Typical first role: role_supervisor
export const teamScopedProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!ctx.permissions.includes(PermissionHandle.VIEW_TEAM_RECORDS)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Accès aux données d'équipe requis.",
    });
  }
  return next({ ctx });
});

// ── departmentScopedProcedure ──
// Requires: perm_view_department_records
// Used by: listDepartmentTasks, listDepartmentIncidents, listDepartmentLeads, listDepartmentOpportunities
// Typical first role: role_department_head
// SCOPE INCLUSIVITY: Includes all teams in the department
export const departmentScopedProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    if (!ctx.permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Accès aux données de département requis.",
      });
    }
    return next({ ctx });
  },
);

// ── enterpriseScopedProcedure ──
// Requires: perm_view_enterprise_records
// Used by: listClients, listSites, listProjects, listAssets (enterprise-wide read)
// Typical first role: role_executive
// SCOPE INCLUSIVITY: Includes all departments and teams in the organization
export const enterpriseScopedProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    if (!ctx.permissions.includes(PermissionHandle.VIEW_ENTERPRISE_RECORDS)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Accès aux données d'entreprise requis.",
      });
    }
    return next({ ctx });
  },
);

// ── managerScopedProcedure ──
// Requires: perm_approve_workflow_action
// Used by: deactivateClient, deactivateSite, deactivateAsset
// Typical first role: role_manager
export const managerScopedProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    if (!ctx.permissions.includes(PermissionHandle.APPROVE_WORKFLOW_ACTION)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Droits de responsable requis.",
      });
    }
    return next({ ctx });
  },
);

// ── adminScopedProcedure ──
// Requires: perm_manage_users
// Used by: Admin operations (Phase 5)
// Typical first role: role_system_admin
export const adminScopedProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!ctx.permissions.includes(PermissionHandle.MANAGE_USERS)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Droits d'administrateur requis.",
    });
  }
  return next({ ctx });
});

// Router and middleware exports
export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
