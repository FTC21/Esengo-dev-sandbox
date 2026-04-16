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
import { createLeadSchema, updateLeadSchema } from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";
import { PermissionHandle } from "@/shared/constants/permissions";

const leadSortFieldEnum = z.enum(["createdAt", "estimatedDealValue"]);
const leadSortSchema = z.object({
  sortField: leadSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const leadRouter = createTRPCRouter({
  createLead: protectedProcedure
    .input(createLeadSchema)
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

      if (input.clientId) {
        const client = await ctx.prisma.client.findFirst({
          where: { id: input.clientId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!client) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Client introuvable." });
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

        const lead = await tx.lead.create({
          data: {
            organizationId: ctx.organizationId,
            createdByUserId: ctx.userId,
            status: "created",
            departmentId,
            clientId: input.clientId ?? undefined,
            sourceChannel: input.sourceChannel,
            estimatedDealValue: input.estimatedDealValue,
            probability: input.probability,
            notes: input.notes,
          },
          include: {
            department: { select: { name: true } },
            client: { select: { name: true } },
            createdByUser: { select: { name: true } },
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
            eventHandle: "lead_created",
            sourceModuleHandle: "lead_opportunity_tracking",
            entityType: "lead",
            entityId: lead.id,
            activityTypeId: defaultActivityType.id,
            statusId: defaultStatus.id,
            departmentId,
            teamId: ctx.teamId ?? undefined,
            eventTimestamp: new Date().toISOString(),
          },
          tx,
        );

        return lead;
      });
    }),

  updateLead: protectedProcedure
    .input(updateLeadSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.lead.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true, createdByUserId: true, departmentId: true },
      });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Lead introuvable." });
      }

      const teamDepartment = ctx.teamId
        ? await ctx.prisma.team.findFirst({
            where: { id: ctx.teamId, organizationId: ctx.organizationId },
            select: { departmentId: true },
          })
        : null;

      const isSelf = existing.createdByUserId === ctx.userId;
      const isTeam =
        ctx.permissions.includes(PermissionHandle.VIEW_TEAM_RECORDS) &&
        Boolean(teamDepartment?.departmentId && existing.departmentId === teamDepartment.departmentId);
      const isDept =
        ctx.permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS) &&
        existing.departmentId === ctx.departmentId;
      const isCorrection = ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS);
      if (!isSelf && !isTeam && !isDept && !isCorrection) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Vous n'avez pas les droits pour modifier ce lead.",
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

      if (input.clientId) {
        const client = await ctx.prisma.client.findFirst({
          where: { id: input.clientId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!client) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Client introuvable." });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.departmentId !== undefined) updateData.departmentId = input.departmentId;
      if (input.clientId !== undefined) updateData.clientId = input.clientId;
      if (input.sourceChannel !== undefined) updateData.sourceChannel = input.sourceChannel;
      if (input.estimatedDealValue !== undefined) updateData.estimatedDealValue = input.estimatedDealValue;
      if (input.probability !== undefined) updateData.probability = input.probability;
      if (input.notes !== undefined) updateData.notes = input.notes;
      return ctx.prisma.lead.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          department: { select: { name: true } },
          client: { select: { name: true } },
          createdByUser: { select: { name: true } },
        },
      });
    }),

  getLead: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const lead = await ctx.prisma.lead.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          department: { select: { name: true } },
          client: { select: { name: true } },
          createdByUser: { select: { name: true } },
        },
      });
      if (!lead) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Lead introuvable." });
      }
      return lead;
    }),

  listMyLeads: protectedProcedure
    .input(offsetPaginationInputSchema.merge(leadSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, createdByUserId: ctx.userId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.lead.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            department: { select: { name: true } },
            client: { select: { name: true } },
          },
        }),
        ctx.prisma.lead.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  listTeamLeads: teamScopedProcedure
    .input(offsetPaginationInputSchema.merge(leadSortSchema))
    .query(async ({ ctx, input }) => {
      if (!ctx.teamId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucune équipe associée à votre compte." });
      }

      const team = await ctx.prisma.team.findFirst({
        where: { id: ctx.teamId, organizationId: ctx.organizationId },
        select: { departmentId: true },
      });
      if (!team) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Équipe introuvable." });
      }

      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, departmentId: team.departmentId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.lead.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            department: { select: { name: true } },
            client: { select: { name: true } },
            createdByUser: { select: { name: true } },
          },
        }),
        ctx.prisma.lead.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  listDepartmentLeads: departmentScopedProcedure
    .input(offsetPaginationInputSchema.merge(leadSortSchema))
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
        ctx.prisma.lead.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            client: { select: { name: true } },
            createdByUser: { select: { name: true } },
          },
        }),
        ctx.prisma.lead.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),
});
