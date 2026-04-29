import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
  managerScopedProcedure,
} from "@/server/trpc/init";
import { createSiteSchema, updateSiteSchema } from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";

const siteSortFieldEnum = z.enum(["name", "createdAt"]);
const siteSortSchema = z.object({
  sortField: siteSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  isActiveOnly: z.boolean().default(true),
});

export const siteRouter = createTRPCRouter({
  createSite: protectedProcedure
    .input(createSiteSchema)
    .mutation(async ({ ctx, input }) => {
      const siteType = await ctx.prisma.refSiteType.findFirst({
        where: { id: input.siteTypeId },
        select: { id: true },
      });
      if (!siteType) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Type de site introuvable." });
      }

      return ctx.prisma.site.create({
        data: {
          organizationId: ctx.organizationId,
          siteTypeId: input.siteTypeId,
          name: input.name,
          address: input.address ?? null,
          neighborhood: input.neighborhood ?? null,
          details: input.details ?? null,
        },
        include: {
          siteType: { select: { labelFr: true, handle: true } },
        },
      });
    }),

  updateSite: protectedProcedure
    .input(updateSiteSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.site.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Site introuvable." });
      }

      if (input.siteTypeId) {
        const siteType = await ctx.prisma.refSiteType.findFirst({
          where: { id: input.siteTypeId },
          select: { id: true },
        });
        if (!siteType) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Type de site introuvable." });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.siteTypeId !== undefined) updateData.siteTypeId = input.siteTypeId;
      if (input.name !== undefined) updateData.name = input.name;
      if (input.address !== undefined) updateData.address = input.address;
      if (input.neighborhood !== undefined) updateData.neighborhood = input.neighborhood;
      if (input.details !== undefined) updateData.details = input.details;

      return ctx.prisma.site.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          siteType: { select: { labelFr: true, handle: true } },
        },
      });
    }),

  getSite: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const site = await ctx.prisma.site.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          siteType: { select: { labelFr: true, handle: true } },
        },
      });
      if (!site) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Site introuvable." });
      }
      return site;
    }),

  listSites: protectedProcedure
    .input(offsetPaginationInputSchema.merge(siteSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = {
        organizationId: ctx.organizationId,
        ...(input.isActiveOnly ? { isActive: true } : {}),
      };

      const [items, totalCount] = await Promise.all([
        ctx.prisma.site.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            siteType: { select: { labelFr: true, handle: true } },
          },
        }),
        ctx.prisma.site.count({ where }),
      ]);

      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  deactivateSite:
    managerScopedProcedure
    .input(
      z.object({
        id: z.string({ error: "L'identifiant du site est requis." }),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const site = await ctx.prisma.site.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true, isActive: true },
      });
      if (!site) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Site introuvable." });
      }

      if (!site.isActive) {
        return { id: site.id, isActive: false };
      }

      const updated = await ctx.prisma.site.update({
        where: { id: site.id },
        data: { isActive: false },
        select: { id: true, isActive: true },
      });

      return updated;
    }),
});
