import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

export const lookupRouter = createTRPCRouter({
  listUsers: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.user.findMany({
      where: {
        organizationId: ctx.organizationId,
        isActive: true,
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
      },
    }),
  ),

  listPriorities: protectedProcedure.query(async () =>
    ctx.prisma.refPriority.findMany({
      where: {
        isActive: true,
      },
      orderBy: [{ sortOrder: "asc" }, { labelFr: "asc" }],
      select: {
        id: true,
        labelFr: true,
        handle: true,
      },
    }),
  ),

  listTeams: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.team.findMany({
      where: {
        organizationId: ctx.organizationId,
        isActive: true,
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
      },
    }),
  ),

  listActivityCategories: protectedProcedure.query(async () =>
    ctx.prisma.refActivityType.findMany({
      where: {
        isActive: true,
      },
      orderBy: [{ sortOrder: "asc" }, { labelFr: "asc" }],
      select: {
        id: true,
        labelFr: true,
        handle: true,
      },
    }),
  ),
});
