import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

// =============================================================================
// BIS Platform — Universal Entity Search (UXA §7.3 + PAT-01)
// Authority: UXA v3.1 (A++ LOCKED) — Prompt UX-01 of 21
// Multi-sector: [U] Universal — entity registry grows per sector config
// Tenant isolation: CONVENTIONS §A6 — organizationId from ctx only, never from input
// =============================================================================

const SEARCHABLE_ENTITIES = {
  client: {
    model: "client",
    displayField: "name",
    searchFields: ["name", "phone", "email"],
    subtitleField: "phone",
    activeFilter: { isActive: true },
  },
  user: {
    model: "user",
    displayField: "name",
    searchFields: ["name", "email"],
    subtitleField: "email",
    activeFilter: { isActive: true },
  },
  site: {
    model: "site",
    displayField: "name",
    searchFields: ["name", "address"],
    subtitleField: "address",
    activeFilter: { isActive: true },
  },
  property: {
    model: "asset",
    displayField: "name",
    searchFields: ["name"],
    subtitleField: null,
    activeFilter: { isActive: true },
  },
  project: {
    model: "project",
    displayField: "name",
    searchFields: ["name"],
    subtitleField: null,
    activeFilter: {},
  },
} as const;

export const entitySearchRouter = createTRPCRouter({
  search: protectedProcedure
    .input(
      z.object({
        entityType: z.enum(["client", "user", "site", "property", "project"]),
        query: z.string().min(2).max(100),
        limit: z.number().min(1).max(20).default(10),
        excludeIds: z.array(z.string()).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const config = SEARCHABLE_ENTITIES[input.entityType];
      const delegates = {
        client: ctx.prisma.client,
        user: ctx.prisma.user,
        site: ctx.prisma.site,
        asset: ctx.prisma.asset,
        project: ctx.prisma.project,
      } as const;
      const delegate = delegates[config.model as keyof typeof delegates] as {
        findMany: (args: Record<string, unknown>) => Promise<Record<string, unknown>[]>;
      };

      const searchConditions = config.searchFields.map((field) => ({
        [field]: { contains: input.query, mode: "insensitive" as const },
      }));

      const results = await delegate.findMany({
        where: {
          organizationId: ctx.organizationId,
          ...config.activeFilter,
          OR: searchConditions,
          ...(input.excludeIds?.length ? { id: { notIn: input.excludeIds } } : {}),
        },
        select: {
          id: true,
          [config.displayField]: true,
          ...(config.subtitleField ? { [config.subtitleField]: true } : {}),
        },
        take: input.limit,
        orderBy: { [config.displayField]: "asc" },
      });

      return results.map((r: Record<string, unknown>) => ({
        id: String(r.id ?? ""),
        label: String(r[config.displayField] ?? ""),
        subtitle: config.subtitleField ? String(r[config.subtitleField] ?? "") : "",
      }));
    }),
});
