import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
  managerScopedProcedure,
} from "@/server/trpc/init";
import { createAssetSchema, updateAssetSchema } from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";

const assetSortFieldEnum = z.enum(["name", "createdAt"]);
const assetSortSchema = z.object({
  sortField: assetSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const assetRouter = createTRPCRouter({
  createAsset: protectedProcedure
    .input(createAssetSchema)
    .mutation(async ({ ctx, input }) => {
      const assetType = await ctx.prisma.refAssetType.findFirst({
        where: { id: input.assetTypeId },
        select: { id: true },
      });
      if (!assetType) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Type d'actif introuvable." });
      }

      return ctx.prisma.asset.create({
        data: {
          organizationId: ctx.organizationId,
          assetTypeId: input.assetTypeId,
          name: input.name,
          description: input.description ?? null,
        },
        include: {
          assetType: { select: { labelFr: true, handle: true } },
        },
      });
    }),

  updateAsset: protectedProcedure
    .input(updateAssetSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.asset.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Actif introuvable." });
      }

      if (input.assetTypeId) {
        const assetType = await ctx.prisma.refAssetType.findFirst({
          where: { id: input.assetTypeId },
          select: { id: true },
        });
        if (!assetType) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Type d'actif introuvable." });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.assetTypeId !== undefined) updateData.assetTypeId = input.assetTypeId;
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;

      return ctx.prisma.asset.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          assetType: { select: { labelFr: true, handle: true } },
        },
      });
    }),

  getAsset: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const asset = await ctx.prisma.asset.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          assetType: { select: { labelFr: true, handle: true } },
        },
      });
      if (!asset) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Actif introuvable." });
      }
      return asset;
    }),

  listAssets: protectedProcedure
    .input(offsetPaginationInputSchema.merge(assetSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = { organizationId: ctx.organizationId, isActive: true };

      const [items, totalCount] = await Promise.all([
        ctx.prisma.asset.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            assetType: { select: { labelFr: true, handle: true } },
          },
        }),
        ctx.prisma.asset.count({ where }),
      ]);

      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  deactivateAsset:
    managerScopedProcedure
    .input(
      z.object({
        id: z.string({ error: "L'identifiant de l'actif est requis." }),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const asset = await ctx.prisma.asset.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true, isActive: true },
      });
      if (!asset) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Actif introuvable." });
      }

      if (!asset.isActive) {
        return { id: asset.id, isActive: false };
      }

      const updated = await ctx.prisma.asset.update({
        where: { id: asset.id },
        data: { isActive: false },
        select: { id: true, isActive: true },
      });

      return updated;
    }),
});
