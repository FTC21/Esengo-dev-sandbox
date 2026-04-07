import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { prisma } from "@/lib/prisma";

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

// Router and middleware exports
export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
