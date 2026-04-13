import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
  teamScopedProcedure,
  departmentScopedProcedure,
} from "@/server/trpc/init";
import { createOpportunitySchema, updateOpportunitySchema } from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";
import { PermissionHandle } from "@/shared/constants/permissions";

const oppSortFieldEnum = z.enum(["createdAt", "estimatedValue"]);
const oppSortSchema = z.object({
  sortField: oppSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

const validateXofInteger = (value: number | undefined, label: string): void => {
  if (value === undefined) return;
  if (!Number.isInteger(value)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `${label} doit etre un entier (XOF sans decimales).`,
    });
  }
};

export const opportunityRouter = createTRPCRouter({
  createOpportunity: protectedProcedure
    .input(createOpportunitySchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucun département associé à votre compte." });
      }

      validateXofInteger(input.estimatedValue, "La valeur estimee");
      validateXofInteger(input.proposalValue, "La valeur de proposition");
      validateXofInteger(input.finalDealValue, "La valeur finale");

      const department = await ctx.prisma.department.findFirst({
        where: { id: ctx.departmentId, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!department) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Departement introuvable." });
      }

      const lead = await ctx.prisma.lead.findFirst({
        where: { id: input.leadId, organizationId: ctx.organizationId },
        select: { id: true, status: true },
      });
      if (!lead) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Lead introuvable." });
      }

      const accountManager = await ctx.prisma.user.findFirst({
        where: { id: ctx.userId, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!accountManager) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Responsable commercial introuvable." });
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

      const currency = await ctx.prisma.refCurrency.findFirst({
        where: { id: input.currencyId },
        select: { id: true },
      });
      if (!currency) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Devise introuvable." });
      }

      return ctx.prisma.opportunity.create({
        data: {
          organizationId: ctx.organizationId,
          status: "evaluation",
          departmentId: ctx.departmentId,
          leadId: input.leadId,
          accountManagerId: ctx.userId,
          clientId: input.clientId ?? null,
          currencyId: input.currencyId,
          estimatedValue: input.estimatedValue,
          proposalValue: input.proposalValue,
          finalDealValue: input.finalDealValue,
          lossReason: input.lossReason,
        },
        include: {
          department: { select: { name: true } },
          lead: { select: { id: true, status: true } },
          accountManager: { select: { name: true } },
          client: { select: { name: true } },
          currency: { select: { handle: true, labelFr: true } },
        },
      });
    }),

  updateOpportunity: protectedProcedure
    .input(updateOpportunitySchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.opportunity.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true, accountManagerId: true, departmentId: true },
      });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Opportunite introuvable." });
      }

      const teamDepartment = ctx.teamId
        ? await ctx.prisma.team.findFirst({
            where: { id: ctx.teamId, organizationId: ctx.organizationId },
            select: { departmentId: true },
          })
        : null;

      const isSelf = existing.accountManagerId === ctx.userId;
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
          message: "Vous n'avez pas les droits pour modifier cette opportunite.",
        });
      }

      validateXofInteger(input.estimatedValue, "La valeur estimee");
      validateXofInteger(input.proposalValue, "La valeur de proposition");
      validateXofInteger(input.finalDealValue, "La valeur finale");

      if (input.departmentId) {
        const department = await ctx.prisma.department.findFirst({
          where: { id: input.departmentId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!department) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Departement introuvable." });
        }
      }

      if (input.leadId) {
        const lead = await ctx.prisma.lead.findFirst({
          where: { id: input.leadId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!lead) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Lead introuvable." });
        }
      }

      if (input.accountManagerId) {
        const accountManager = await ctx.prisma.user.findFirst({
          where: { id: input.accountManagerId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!accountManager) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Responsable commercial introuvable." });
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

      if (input.currencyId) {
        const currency = await ctx.prisma.refCurrency.findFirst({
          where: { id: input.currencyId },
          select: { id: true },
        });
        if (!currency) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Devise introuvable." });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.departmentId !== undefined) updateData.departmentId = input.departmentId;
      if (input.leadId !== undefined) updateData.leadId = input.leadId;
      if (input.accountManagerId !== undefined) updateData.accountManagerId = input.accountManagerId;
      if (input.clientId !== undefined) updateData.clientId = input.clientId;
      if (input.currencyId !== undefined) updateData.currencyId = input.currencyId;
      if (input.estimatedValue !== undefined) updateData.estimatedValue = input.estimatedValue;
      if (input.proposalValue !== undefined) updateData.proposalValue = input.proposalValue;
      if (input.finalDealValue !== undefined) updateData.finalDealValue = input.finalDealValue;
      if (input.lossReason !== undefined) updateData.lossReason = input.lossReason;
      return ctx.prisma.opportunity.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          department: { select: { name: true } },
          lead: { select: { id: true, status: true } },
          accountManager: { select: { name: true } },
          client: { select: { name: true } },
          currency: { select: { handle: true, labelFr: true } },
        },
      });
    }),

  getOpportunity: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const opportunity = await ctx.prisma.opportunity.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          department: { select: { name: true } },
          lead: { select: { id: true, status: true } },
          accountManager: { select: { name: true, email: true } },
          client: { select: { name: true } },
          currency: { select: { handle: true } },
        },
      });
      if (!opportunity) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Opportunite introuvable." });
      }
      return opportunity;
    }),

  listMyOpportunities: protectedProcedure
    .input(offsetPaginationInputSchema.merge(oppSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, accountManagerId: ctx.userId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.opportunity.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            department: { select: { name: true } },
            lead: { select: { status: true } },
            client: { select: { name: true } },
            currency: { select: { handle: true } },
          },
        }),
        ctx.prisma.opportunity.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  listTeamOpportunities: teamScopedProcedure
    .input(offsetPaginationInputSchema.merge(oppSortSchema))
    .query(async ({ ctx, input }) => {
      if (!ctx.teamId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucune equipe associee a votre compte." });
      }

      const team = await ctx.prisma.team.findFirst({
        where: { id: ctx.teamId, organizationId: ctx.organizationId },
        select: { departmentId: true },
      });
      if (!team) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Equipe introuvable." });
      }

      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, departmentId: team.departmentId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.opportunity.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            lead: { select: { status: true } },
            accountManager: { select: { name: true } },
            client: { select: { name: true } },
            currency: { select: { handle: true } },
          },
        }),
        ctx.prisma.opportunity.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  listDepartmentOpportunities: departmentScopedProcedure
    .input(offsetPaginationInputSchema.merge(oppSortSchema))
    .query(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, departmentId: ctx.departmentId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.opportunity.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            lead: { select: { status: true } },
            accountManager: { select: { name: true } },
            client: { select: { name: true } },
            currency: { select: { handle: true } },
          },
        }),
        ctx.prisma.opportunity.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),
});
