import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createTRPCRouter,
  protectedProcedure,
  managerScopedProcedure,
} from "@/server/trpc/init";
import {
  createClientSchema,
  updateClientSchema,
} from "@/shared/schemas";
import { offsetPaginationInputSchema } from "@/shared/schemas/base/pagination";

const clientSortFieldEnum = z.enum(["name", "createdAt"]);
const clientSortSchema = z.object({
  sortField: clientSortFieldEnum.default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  isActiveOnly: z.boolean().default(true),
});

export const clientRouter = createTRPCRouter({
  createClient: protectedProcedure
    .input(createClientSchema)
    .mutation(async ({ ctx, input }) => {
      const clientType = await ctx.prisma.refClientType.findFirst({
        where: { id: input.clientTypeId },
        select: { id: true },
      });
      if (!clientType) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Type de client introuvable." });
      }

      return ctx.prisma.client.create({
        data: {
          organizationId: ctx.organizationId,
          clientTypeId: input.clientTypeId,
          name: input.name,
          phone: input.phone ?? null,
          email: input.email ?? null,
          notes: input.notes ?? null,
        },
        include: {
          clientType: { select: { labelFr: true, handle: true } },
        },
      });
    }),

  updateClient: protectedProcedure
    .input(updateClientSchema)
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.prisma.client.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true },
      });
      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Client introuvable." });
      }

      if (input.clientTypeId) {
        const clientType = await ctx.prisma.refClientType.findFirst({
          where: { id: input.clientTypeId },
          select: { id: true },
        });
        if (!clientType) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Type de client introuvable." });
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.clientTypeId !== undefined) updateData.clientTypeId = input.clientTypeId;
      if (input.name !== undefined) updateData.name = input.name;
      if (input.phone !== undefined) updateData.phone = input.phone;
      if (input.email !== undefined) updateData.email = input.email;
      if (input.notes !== undefined) updateData.notes = input.notes;

      return ctx.prisma.client.update({
        where: { id: existing.id },
        data: updateData,
        include: {
          clientType: { select: { labelFr: true, handle: true } },
        },
      });
    }),

  getClient: protectedProcedure
    .input(z.object({ id: z.string({ error: "L'identifiant est requis." }) }))
    .query(async ({ ctx, input }) => {
      const client = await ctx.prisma.client.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        include: {
          clientType: { select: { labelFr: true, handle: true } },
        },
      });
      if (!client) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Client introuvable." });
      }
      return client;
    }),

  listClients: protectedProcedure
    .input(offsetPaginationInputSchema.merge(clientSortSchema))
    .query(async ({ ctx, input }) => {
      const skip = (input.page - 1) * input.pageSize;
      const where = {
        organizationId: ctx.organizationId,
        ...(input.isActiveOnly ? { isActive: true } : {}),
      };

      const [items, totalCount] = await Promise.all([
        ctx.prisma.client.findMany({
          where,
          orderBy: [{ [input.sortField]: input.sortOrder }, { id: input.sortOrder }],
          skip,
          take: input.pageSize,
          include: {
            clientType: { select: { labelFr: true, handle: true } },
          },
        }),
        ctx.prisma.client.count({ where }),
      ]);

      return { items, totalCount, hasNextPage: skip + input.pageSize < totalCount };
    }),

  deactivateClient:
    managerScopedProcedure
    .input(
      z.object({
        id: z.string({ error: "L'identifiant du client est requis." }),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const client = await ctx.prisma.client.findFirst({
        where: { id: input.id, organizationId: ctx.organizationId },
        select: { id: true, isActive: true },
      });
      if (!client) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Client introuvable." });
      }

      if (!client.isActive) {
        return { id: client.id, isActive: false };
      }

      const updated = await ctx.prisma.client.update({
        where: { id: client.id },
        data: { isActive: false },
        select: { id: true, isActive: true },
      });

      // Phase 4: generate AuditEntry here (§7.1)
      return updated;
    }),
});
