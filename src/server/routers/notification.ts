import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

const notificationCategorySchema = z.enum([
  "signal",
  "infrastructure",
  "governance",
  "system",
]);

export const notificationRouter = createTRPCRouter({
  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(50).default(20),
        cursor: z.string().optional(),
        category: notificationCategorySchema.optional(),
        unreadOnly: z.boolean().default(false),
      }),
    )
    .query(async ({ ctx, input }) => {
      // Self-scoped: filtered by ctx.userId.
      const notifications = await ctx.prisma.notification.findMany({
        where: {
          recipientUserId: ctx.userId,
          organizationId: ctx.organizationId,
          isActive: true,
          ...(input.category ? { category: input.category } : {}),
          ...(input.unreadOnly ? { readAt: null } : {}),
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
      });

      const hasMore = notifications.length > input.limit;
      const items = hasMore ? notifications.slice(0, input.limit) : notifications;

      return {
        items,
        nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
      };
    }),

  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    // Self-scoped: filtered by ctx.userId.
    const count = await ctx.prisma.notification.count({
      where: {
        recipientUserId: ctx.userId,
        organizationId: ctx.organizationId,
        readAt: null,
        isActive: true,
      },
    });
    return { count };
  }),

  markRead: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      // Self-scoped: filtered by ctx.userId.
      await ctx.prisma.notification.updateMany({
        where: {
          id: input.id,
          recipientUserId: ctx.userId,
          organizationId: ctx.organizationId,
        },
        data: { readAt: new Date() },
      });
      return { success: true };
    }),

  markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
    // Self-scoped: filtered by ctx.userId.
    await ctx.prisma.notification.updateMany({
      where: {
        recipientUserId: ctx.userId,
        organizationId: ctx.organizationId,
        readAt: null,
        isActive: true,
      },
      data: { readAt: new Date() },
    });
    return { success: true };
  }),

  getPreferences: protectedProcedure.query(async ({ ctx }) => {
    // Self-scoped: filtered by ctx.userId.
    const prefs = await ctx.prisma.notificationPreference.findUnique({
      where: { userId: ctx.userId },
    });

    return (
      prefs ?? {
        whatsappEnabled: true,
        emailEnabled: true,
        digestEnabled: true,
        quietHoursStart: null,
        quietHoursEnd: null,
      }
    );
  }),

  updatePreferences: protectedProcedure
    .input(
      z.object({
        whatsappEnabled: z.boolean().optional(),
        emailEnabled: z.boolean().optional(),
        digestEnabled: z.boolean().optional(),
        quietHoursStart: z.string().nullable().optional(),
        quietHoursEnd: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Self-scoped: filtered by ctx.userId.
      return ctx.prisma.notificationPreference.upsert({
        where: { userId: ctx.userId },
        create: {
          userId: ctx.userId,
          ...input,
        },
        update: input,
      });
    }),
});
