import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
  teamScopedProcedure,
  departmentScopedProcedure,
} from "@/server/trpc/init";
import { ingestEvent } from "@/modules/capture/service";
import { applySession } from "@/lib/prisma-rls";
import { createIncidentSchema, updateIncidentSchema } from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";
import { PermissionHandle } from "@/shared/constants/permissions";

const incidentSortFieldEnum = z.enum(["createdAt", "severityLevel"]);
const incidentSortSchema = z.object({
  sortField: incidentSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const incidentRouter = createTRPCRouter({
  createIncident: protectedProcedure
    .input(createIncidentSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucun département associé à votre compte." });
      }
      const departmentId = ctx.departmentId;

      const department = await ctx.prisma.department.findFirst({
        where: { id: ctx.departmentId, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!department) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Département introuvable." });
      }

      if (input.teamId) {
        const team = await ctx.prisma.team.findFirst({
          where: { id: input.teamId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!team) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Équipe introuvable." });
        }
      }

      return ctx.prisma.$transaction(async (tx) => {
        await applySession(tx, ctx.userId, ctx.organizationId);
        const defaultActivityType = await tx.refActivityType.findFirst({
          where: { handle: "administrative", isActive: true },
          select: { id: true },
        });
        const defaultStatus = await tx.refStatus.findFirst({
          where: { handle: "active", isActive: true },
          select: { id: true },
        });
        if (!defaultActivityType || !defaultStatus) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Configuration des références d'événement introuvable.",
          });
        }

        const incident = await tx.incident.create({
          data: {
            organizationId: ctx.organizationId,
            reportedByUserId: ctx.userId,
            status: "reported",
            departmentId,
            teamId: input.teamId ?? undefined,
            severityLevel: input.severityLevel,
            category: input.category,
            description: input.description,
          },
          include: {
            department: { select: { name: true } },
            team: { select: { name: true } },
            reportedByUser: { select: { name: true } },
          },
        });

        await ingestEvent(
          {
            prisma: ctx.prisma,
            organizationId: ctx.organizationId,
            userId: ctx.userId,
            departmentId,
            teamId: ctx.teamId ?? null,
          },
          {
            eventHandle: "incident_reported",
            sourceModuleHandle: "incident_issue_reporting",
            entityType: "incident",
            entityId: incident.id,
            activityTypeId: defaultActivityType.id,
            statusId: defaultStatus.id,
            departmentId,
            teamId: input.teamId ?? undefined,
            eventTimestamp: new Date().toISOString(),
          },
          tx,
        );

        return incident;
      });
    }),

  updateIncident: protectedProcedure
    .input(updateIncidentSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.incident.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true, reportedByUserId: true, teamId: true, departmentId: true },
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Incident introuvable." });

      const isSelf = existing.reportedByUserId === ctx.userId;
      const isTeam =
        ctx.permissions.includes(PermissionHandle.VIEW_TEAM_RECORDS) && existing.teamId === ctx.teamId;
      const isDept =
        ctx.permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS) &&
        existing.departmentId === ctx.departmentId;
      const isCorrection = ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS);
      if (!isSelf && !isTeam && !isDept && !isCorrection) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Vous n'avez pas les droits pour modifier cet incident.",
        });
      }

      if (input.departmentId) {
        const department = await ctx.prisma.department.findFirst({
          where: { id: input.departmentId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!department) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Département introuvable." });
        }
      }

      if (input.teamId) {
        const team = await ctx.prisma.team.findFirst({
          where: { id: input.teamId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!team) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Équipe introuvable." });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.departmentId !== undefined) updateData.departmentId = input.departmentId;
      if (input.teamId !== undefined) updateData.teamId = input.teamId;
      if (input.severityLevel !== undefined) updateData.severityLevel = input.severityLevel;
      if (input.category !== undefined) updateData.category = input.category;
      if (input.description !== undefined) updateData.description = input.description;
      return ctx.prisma.incident.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          department: { select: { name: true } },
          team: { select: { name: true } },
        },
      });
    }),

  getIncident: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const incident = await ctx.prisma.incident.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          department: { select: { name: true } },
          team: { select: { name: true } },
          reportedByUser: { select: { name: true, email: true } },
        },
      });
      if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: "Incident introuvable." });
      return incident;
    }),

  listMyIncidents: protectedProcedure
    .input(offsetPaginationInputSchema.merge(incidentSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, reportedByUserId: ctx.userId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.incident.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            department: { select: { name: true } },
            team: { select: { name: true } },
          },
        }),
        ctx.prisma.incident.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  /** Offset cursor (= skip) for `useInfiniteQuery`; `cursor` / `direction` are injected by tRPC. */
  listMyIncidentsInfinite: protectedProcedure
    .input(
      z
        .object({
          limit: z
            .number()
            .int()
            .min(1, { message: "La taille de page doit être au moins 1." })
            .max(100, { message: "La taille de page ne peut pas dépasser 100." })
            .default(20),
          cursor: z.number().int().min(0).nullish(),
          direction: z.enum(["forward", "backward"]).default("forward"),
        })
        .merge(incidentSortSchema),
    )
    .query(async ({ ctx, input }) => {
      void input.direction;
      const limit = input.limit;
      const skip = input.cursor ?? 0;
      const where = { organizationId: ctx.organizationId, reportedByUserId: ctx.userId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.incident.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: limit,
          include: {
            department: { select: { name: true } },
            team: { select: { name: true } },
          },
        }),
        ctx.prisma.incident.count({ where }),
      ]);
      const nextCursor = skip + limit < totalCount ? skip + limit : undefined;
      return { items, nextCursor };
    }),

  listTeamIncidents: teamScopedProcedure
    .input(offsetPaginationInputSchema.merge(incidentSortSchema))
    .query(async ({ ctx, input }) => {
      if (!ctx.teamId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucune équipe associée à votre compte." });
      }

      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, teamId: ctx.teamId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.incident.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            department: { select: { name: true } },
            reportedByUser: { select: { name: true } },
          },
        }),
        ctx.prisma.incident.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  listDepartmentIncidents: departmentScopedProcedure
    .input(offsetPaginationInputSchema.merge(incidentSortSchema))
    .query(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun département associé à votre compte.",
        });
      }

      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, departmentId: ctx.departmentId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.incident.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            team: { select: { name: true } },
            reportedByUser: { select: { name: true } },
          },
        }),
        ctx.prisma.incident.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),
});
