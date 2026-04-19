import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

const MAX_RESULTS = 5;

type DuplicateResult = {
  id: string;
  createdAt: Date;
  data: Record<string, unknown>;
};

export const duplicateCheckRouter = createTRPCRouter({
  checkDuplicates: protectedProcedure
    .input(
      z
        .object({
          entityType: z.enum(["client", "lead", "site"]),
          values: z.record(z.string(), z.string().optional()),
        })
        .strict(),
    )
    .query(async ({ ctx, input }) => {
      const orgId = ctx.organizationId;
      const values = input.values;

      const delegates = {
        client: async (): Promise<DuplicateResult[]> => {
          const orConditions: Array<Record<string, unknown>> = [];

          if (values.name?.trim()) {
            orConditions.push({
              name: { contains: values.name.trim(), mode: "insensitive" as const },
            });
          }

          if (values.phone?.trim()) {
            orConditions.push({
              phone: { equals: values.phone.trim() },
            });
          }

          if (orConditions.length === 0) {
            return [];
          }

          const records = await ctx.prisma.client.findMany({
            where: {
              organizationId: orgId,
              isActive: true,
              OR: orConditions,
            },
            select: {
              id: true,
              name: true,
              phone: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
            take: MAX_RESULTS,
          });

          return records.map((record) => ({
            id: record.id,
            createdAt: record.createdAt,
            data: {
              name: record.name,
              phone: record.phone,
            },
          }));
        },

        lead: async (): Promise<DuplicateResult[]> => {
          if (!values.clientId?.trim()) {
            return [];
          }

          const records = await ctx.prisma.lead.findMany({
            where: {
              organizationId: orgId,
              clientId: values.clientId.trim(),
            },
            select: {
              id: true,
              clientId: true,
              sourceChannel: true,
              status: true,
              createdAt: true,
              createdByUser: {
                select: {
                  name: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
            take: MAX_RESULTS,
          });

          return records.map((record) => ({
            id: record.id,
            createdAt: record.createdAt,
            data: {
              id: record.id,
              clientId: record.clientId,
              sourceChannel: record.sourceChannel,
              status: record.status,
              createdByUser: {
                name: record.createdByUser.name,
              },
            },
          }));
        },

        site: async (): Promise<DuplicateResult[]> => {
          if (!values.name?.trim()) {
            return [];
          }

          const records = await ctx.prisma.site.findMany({
            where: {
              organizationId: orgId,
              isActive: true,
              name: { contains: values.name.trim(), mode: "insensitive" as const },
            },
            select: {
              id: true,
              name: true,
              address: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
            take: MAX_RESULTS,
          });

          return records.map((record) => ({
            id: record.id,
            createdAt: record.createdAt,
            data: {
              name: record.name,
              address: record.address,
            },
          }));
        },
      } satisfies Record<"client" | "lead" | "site", () => Promise<DuplicateResult[]>>;

      return delegates[input.entityType]();
    }),
});
