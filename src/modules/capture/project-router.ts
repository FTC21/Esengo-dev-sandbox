import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";
import { createProjectSchema, updateProjectSchema } from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";

const projectSortFieldEnum = z.enum(["name", "createdAt", "status"]);
const projectSortSchema = z.object({
  sortField: projectSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const projectRouter = createTRPCRouter({
  createProject: protectedProcedure
    .input(createProjectSchema)
    .mutation(async ({ ctx, input }) => {
      if (input.departmentId) {
        const department = await ctx.prisma.department.findFirst({
          where: { id: input.departmentId, organizationId: ctx.organizationId },
          select: { id: true },
        });
        if (!department) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Département introuvable." });
        }
      }

      return ctx.prisma.project.create({
        data: {
          organizationId: ctx.organizationId,
          departmentId: input.departmentId ?? null,
          name: input.name,
          description: input.description ?? null,
          status: "active",
        },
        include: {
          department: { select: { name: true } },
        },
      });
    }),

  updateProject: protectedProcedure
    .input(updateProjectSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.project.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Projet introuvable." });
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

      const updateData: Record<string, unknown> = {};
      if (input.departmentId !== undefined) updateData.departmentId = input.departmentId;
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.status !== undefined) updateData.status = input.status;

      return ctx.prisma.project.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          department: { select: { name: true } },
        },
      });
    }),

  getProject: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const project = await ctx.prisma.project.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          department: { select: { name: true } },
        },
      });
      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Projet introuvable." });
      }
      return project;
    }),

  listProjects: protectedProcedure
    .input(offsetPaginationInputSchema.merge(projectSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, NOT: { status: "cancelled" } };

      const [items, totalCount] = await Promise.all([
        ctx.prisma.project.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            department: { select: { name: true } },
          },
        }),
        ctx.prisma.project.count({ where }),
      ]);

      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),
});
