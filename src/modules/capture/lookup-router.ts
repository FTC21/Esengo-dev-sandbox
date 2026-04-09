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

  listPriorities: protectedProcedure.query(async ({ ctx }) =>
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

  listClients: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.client.findMany({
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

  listAssets: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.asset.findMany({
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

  listProjects: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.project.findMany({
      where: {
        organizationId: ctx.organizationId,
        NOT: { status: "cancelled" },
      },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
      },
    }),
  ),

  listUnits: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.refUnit.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { labelFr: "asc" }],
      select: {
        id: true,
        labelFr: true,
        handle: true,
      },
    }),
  ),

  listCurrencies: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.refCurrency.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { labelFr: "asc" }],
      select: {
        id: true,
        labelFr: true,
        handle: true,
      },
    }),
  ),

  listMyTasks: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.task.findMany({
      where: {
        organizationId: ctx.organizationId,
        assignedUserId: ctx.userId,
        status: { not: "completed" },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 50,
      select: {
        id: true,
        title: true,
      },
    }),
  ),

  listActivityCategories: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.activityCategory.findMany({
      where: {
        isActive: true,
      },
      orderBy: [{ labelFr: "asc" }, { id: "asc" }],
      select: {
        id: true,
        labelFr: true,
        handle: true,
      },
    }),
  ),

  listClientTypes: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.refClientType.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { labelFr: "asc" }],
      select: {
        id: true,
        labelFr: true,
        handle: true,
      },
    }),
  ),

  listSiteTypes: protectedProcedure.query(async ({ ctx }) =>
    ctx.prisma.refSiteType.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { labelFr: "asc" }],
      select: {
        id: true,
        labelFr: true,
        handle: true,
      },
    }),
  ),
});
