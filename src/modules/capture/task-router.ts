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
import { createTaskSchema, updateTaskSchema } from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";
import { PermissionHandle } from "@/shared/constants/permissions";

const taskSortFieldEnum = z.enum(["createdAt", "dueDate", "status"]);
const taskSortSchema = z.object({
  sortField: taskSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const taskRouter = createTRPCRouter({
  createTask: protectedProcedure
    .input(createTaskSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucun département associé à votre compte." });
      }
      const departmentId = ctx.departmentId;

      const department = await ctx.prisma.department.findFirst({
        where: { id: ctx.departmentId, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!department) throw new TRPCError({ code: "NOT_FOUND", message: "Département introuvable." });

      if (input.teamId) {
        const team = await ctx.prisma.team.findFirst({
          where: { id: input.teamId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!team) throw new TRPCError({ code: "NOT_FOUND", message: "Équipe introuvable." });
      }

      const assignedUser = await ctx.prisma.user.findFirst({
        where: { id: input.assignedUserId, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!assignedUser) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Utilisateur assigné introuvable." });
      }

      const priority = await ctx.prisma.refPriority.findFirst({
        where: { id: input.priorityId },
        select: { id: true },
      });
      if (!priority) throw new TRPCError({ code: "NOT_FOUND", message: "Priorité introuvable." });

      if (input.workflowTemplateId) {
        const workflowTemplate = await ctx.prisma.workflowTemplate.findFirst({
          where: { id: input.workflowTemplateId },
          select: { id: true },
        });
        if (!workflowTemplate) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Modèle de workflow introuvable." });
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

        const task = await tx.task.create({
          data: {
            organizationId: ctx.organizationId,
            createdByUserId: ctx.userId,
            status: "created",
            title: input.title,
            description: input.description,
            category: input.category,
            departmentId,
            teamId: input.teamId ?? undefined,
            assignedUserId: input.assignedUserId,
            priorityId: input.priorityId,
            workflowTemplateId: input.workflowTemplateId ?? null,
            dueDate: new Date(input.dueDate),
            estimatedMinutes: input.estimatedMinutes ?? null,
            isBillable: input.isBillable ?? false,
          },
          include: {
            department: { select: { name: true } },
            team: { select: { name: true } },
            assignedUser: { select: { name: true } },
            priority: { select: { labelFr: true, handle: true } },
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
            eventHandle: "task_created",
            sourceModuleHandle: "operational_task_execution",
            entityType: "task",
            entityId: task.id,
            activityTypeId: defaultActivityType.id,
            statusId: defaultStatus.id,
            departmentId,
            teamId: input.teamId ?? undefined,
            eventTimestamp: new Date().toISOString(),
          },
          tx,
        );

        return task;
      });
    }),

  updateTask: protectedProcedure
    .input(updateTaskSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.task.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true, assignedUserId: true, createdByUserId: true, teamId: true, departmentId: true },
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Tâche introuvable." });

      const isSelf = existing.assignedUserId === ctx.userId || existing.createdByUserId === ctx.userId;
      const isTeam =
        ctx.permissions.includes(PermissionHandle.VIEW_TEAM_RECORDS) && existing.teamId === ctx.teamId;
      const isDept =
        ctx.permissions.includes(PermissionHandle.VIEW_DEPARTMENT_RECORDS) &&
        existing.departmentId === ctx.departmentId;
      const isCorrection = ctx.permissions.includes(PermissionHandle.CORRECT_ERRONEOUS_RECORDS);
      if (!isSelf && !isTeam && !isDept && !isCorrection) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Vous n'avez pas les droits pour modifier cette tâche." });
      }

      if (input.departmentId) {
        const department = await ctx.prisma.department.findFirst({
          where: { id: input.departmentId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!department) throw new TRPCError({ code: "NOT_FOUND", message: "Département introuvable." });
      }
      if (input.teamId) {
        const team = await ctx.prisma.team.findFirst({
          where: { id: input.teamId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!team) throw new TRPCError({ code: "NOT_FOUND", message: "Équipe introuvable." });
      }
      if (input.assignedUserId) {
        const assignedUser = await ctx.prisma.user.findFirst({
          where: { id: input.assignedUserId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!assignedUser) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Utilisateur assigné introuvable." });
        }
      }
      if (input.priorityId) {
        const priority = await ctx.prisma.refPriority.findFirst({
          where: { id: input.priorityId },
          select: { id: true },
        });
        if (!priority) throw new TRPCError({ code: "NOT_FOUND", message: "Priorité introuvable." });
      }
      if (input.workflowTemplateId) {
        const workflowTemplate = await ctx.prisma.workflowTemplate.findFirst({
          where: { id: input.workflowTemplateId },
          select: { id: true },
        });
        if (!workflowTemplate) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Modèle de workflow introuvable." });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.title !== undefined) updateData.title = input.title;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.category !== undefined) updateData.category = input.category;
      if (input.departmentId !== undefined) updateData.departmentId = input.departmentId;
      if (input.teamId !== undefined) updateData.teamId = input.teamId;
      if (input.assignedUserId !== undefined) updateData.assignedUserId = input.assignedUserId;
      if (input.priorityId !== undefined) updateData.priorityId = input.priorityId;
      if (input.workflowTemplateId !== undefined) updateData.workflowTemplateId = input.workflowTemplateId;
      if (input.dueDate !== undefined) updateData.dueDate = new Date(input.dueDate);
      if (input.estimatedMinutes !== undefined) updateData.estimatedMinutes = input.estimatedMinutes;
      if (input.isBillable !== undefined) updateData.isBillable = input.isBillable;
      return ctx.prisma.task.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          department: { select: { name: true } },
          team: { select: { name: true } },
          assignedUser: { select: { name: true } },
          priority: { select: { labelFr: true, handle: true } },
        },
      });
    }),

  getTask: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const task = await ctx.prisma.task.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          department: { select: { name: true } },
          team: { select: { name: true } },
          assignedUser: { select: { name: true, email: true } },
          createdByUser: { select: { name: true } },
          priority: { select: { labelFr: true, handle: true } },
          workflowTemplate: { select: { labelFr: true } },
        },
      });
      if (!task) throw new TRPCError({ code: "NOT_FOUND", message: "Tâche introuvable." });
      return task;
    }),

  listMyTasks: protectedProcedure
    .input(offsetPaginationInputSchema.merge(taskSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, assignedUserId: ctx.userId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.task.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            department: { select: { name: true } },
            team: { select: { name: true } },
            priority: { select: { labelFr: true, handle: true } },
          },
        }),
        ctx.prisma.task.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  listTeamTasks: teamScopedProcedure
    .input(offsetPaginationInputSchema.merge(taskSortSchema))
    .query(async ({ ctx, input }) => {
      if (!ctx.teamId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucune équipe associée à votre compte." });
      }

      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, teamId: ctx.teamId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.task.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            assignedUser: { select: { name: true } },
            department: { select: { name: true } },
            priority: { select: { labelFr: true, handle: true } },
          },
        }),
        ctx.prisma.task.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  listDepartmentTasks: departmentScopedProcedure
    .input(offsetPaginationInputSchema.merge(taskSortSchema))
    .query(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Aucun département associé à votre compte." });
      }

      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, departmentId: ctx.departmentId };
      const [items, totalCount] = await Promise.all([
        ctx.prisma.task.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            assignedUser: { select: { name: true } },
            team: { select: { name: true } },
            priority: { select: { labelFr: true, handle: true } },
          },
        }),
        ctx.prisma.task.count({ where }),
      ]);
      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),
});
