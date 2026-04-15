import { z } from "zod";
import { PermissionHandle } from "@/shared/constants/permissions";
import { filterSelfAuditEntries } from "@/server/rbac/sod-record-level";
import { createTRPCRouter, protectedProcedure, requirePermission } from "@/server/trpc/init";

const cursorSchema = z.object({
  limit: z.number().min(1).max(100).default(50),
  cursor: z.string().optional(),
});

const actionSchema = z.enum(["CREATE", "UPDATE", "SOFT_DELETE"]);

export const auditRouter = createTRPCRouter({
  getByRecord: protectedProcedure
    .input(
      cursorSchema.extend({
        tableName: z.string().min(1),
        recordId: z.string().min(1),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requirePermission(ctx, PermissionHandle.VIEW_AUDIT_RECORDS, "audit.getByRecord");

      const entries = await ctx.prisma.auditEntry.findMany({
        where: {
          organizationId: ctx.organizationId,
          tableName: input.tableName,
          recordId: input.recordId,
        },
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        include: {
          performedByUser: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      const visibleEntries = filterSelfAuditEntries(
        entries,
        ctx.userId,
        ctx.permissions.includes(PermissionHandle.VIEW_RESTRICTED_LOGS),
      );
      const hasMore = visibleEntries.length > input.limit;
      const items = hasMore ? visibleEntries.slice(0, input.limit) : visibleEntries;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null };
    }),

  getByUser: protectedProcedure
    .input(
      cursorSchema.extend({
        userId: z.string().min(1),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requirePermission(ctx, PermissionHandle.VIEW_AUDIT_RECORDS, "audit.getByUser");

      const entries = await ctx.prisma.auditEntry.findMany({
        where: {
          organizationId: ctx.organizationId,
          performedByUserId: input.userId,
        },
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        include: {
          performedByUser: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      const visibleEntries = filterSelfAuditEntries(
        entries,
        ctx.userId,
        ctx.permissions.includes(PermissionHandle.VIEW_RESTRICTED_LOGS),
      );
      const hasMore = visibleEntries.length > input.limit;
      const items = hasMore ? visibleEntries.slice(0, input.limit) : visibleEntries;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null };
    }),

  getByTimeRange: protectedProcedure
    .input(
      cursorSchema.extend({
        from: z.string().datetime(),
        to: z.string().datetime(),
        tableName: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requirePermission(ctx, PermissionHandle.VIEW_AUDIT_RECORDS, "audit.getByTimeRange");

      const entries = await ctx.prisma.auditEntry.findMany({
        where: {
          organizationId: ctx.organizationId,
          timestamp: {
            gte: new Date(input.from),
            lte: new Date(input.to),
          },
          ...(input.tableName ? { tableName: input.tableName } : {}),
        },
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        include: {
          performedByUser: {
            select: { id: true, name: true },
          },
        },
      });

      const visibleEntries = filterSelfAuditEntries(
        entries,
        ctx.userId,
        ctx.permissions.includes(PermissionHandle.VIEW_RESTRICTED_LOGS),
      );
      const hasMore = visibleEntries.length > input.limit;
      const items = hasMore ? visibleEntries.slice(0, input.limit) : visibleEntries;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null };
    }),

  getByAction: protectedProcedure
    .input(
      cursorSchema.extend({
        action: actionSchema,
      }),
    )
    .query(async ({ ctx, input }) => {
      await requirePermission(ctx, PermissionHandle.VIEW_AUDIT_RECORDS, "audit.getByAction");

      const entries = await ctx.prisma.auditEntry.findMany({
        where: {
          organizationId: ctx.organizationId,
          action: input.action,
        },
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        include: {
          performedByUser: {
            select: { id: true, name: true },
          },
        },
      });

      const visibleEntries = filterSelfAuditEntries(
        entries,
        ctx.userId,
        ctx.permissions.includes(PermissionHandle.VIEW_RESTRICTED_LOGS),
      );
      const hasMore = visibleEntries.length > input.limit;
      const items = hasMore ? visibleEntries.slice(0, input.limit) : visibleEntries;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null };
    }),

  search: protectedProcedure
    .input(
      cursorSchema.extend({
        tableName: z.string().optional(),
        action: actionSchema.optional(),
        userId: z.string().optional(),
        from: z.string().datetime().optional(),
        to: z.string().datetime().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requirePermission(ctx, PermissionHandle.VIEW_AUDIT_RECORDS, "audit.search");

      const entries = await ctx.prisma.auditEntry.findMany({
        where: {
          organizationId: ctx.organizationId,
          ...(input.tableName ? { tableName: input.tableName } : {}),
          ...(input.action ? { action: input.action } : {}),
          ...(input.userId ? { performedByUserId: input.userId } : {}),
          ...(input.from || input.to
            ? {
                timestamp: {
                  ...(input.from ? { gte: new Date(input.from) } : {}),
                  ...(input.to ? { lte: new Date(input.to) } : {}),
                },
              }
            : {}),
        },
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        include: {
          performedByUser: {
            select: { id: true, name: true },
          },
        },
      });

      const visibleEntries = filterSelfAuditEntries(
        entries,
        ctx.userId,
        ctx.permissions.includes(PermissionHandle.VIEW_RESTRICTED_LOGS),
      );
      const hasMore = visibleEntries.length > input.limit;
      const items = hasMore ? visibleEntries.slice(0, input.limit) : visibleEntries;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null };
    }),

  getRestrictedLogs: protectedProcedure
    .input(
      cursorSchema.extend({
        category: z.enum(["auth_event", "permission_change", "remediation_action", "target_change"]),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requirePermission(
        ctx,
        PermissionHandle.VIEW_RESTRICTED_LOGS,
        "audit.getRestrictedLogs",
      );

      const entries = await ctx.prisma.auditEntry.findMany({
        where: {
          organizationId: ctx.organizationId,
          tableName: input.category,
        },
        orderBy: [{ timestamp: "desc" }, { id: "desc" }],
        take: input.limit + 1,
        ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
        include: {
          performedByUser: {
            select: { id: true, name: true, email: true },
          },
        },
      });

      const hasMore = entries.length > input.limit;
      const items = hasMore ? entries.slice(0, input.limit) : entries;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null };
    }),
});
