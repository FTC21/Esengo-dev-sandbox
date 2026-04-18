import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

// =============================================================================
// BIS Platform — Quick-Create Router (UXA PAT-03)
// Authority: UXA v3.1 (A++ LOCKED) — Prompt UX-02 of 21
// Tenant isolation: CONVENTIONS §A6 — organizationId from ctx ONLY
// Audit: P16 Prisma extension auto-emits audit entry on create
// =============================================================================

export const quickCreateRouter = createTRPCRouter({
  createClient: protectedProcedure
    .input(
      z
        .object({
          name: z.string().min(1, "Nom obligatoire"),
          phone: z
            .string()
            .transform((val) => val.trim())
            .optional()
            .refine((val) => !val || /^\+?[\d\s-]{8,}$/.test(val), {
              message: "Numéro invalide (min 8 chiffres)",
            }),
        })
        .strict(),
    )
    .mutation(async ({ ctx, input }) => {
      const defaultType = await ctx.prisma.refClientType.findFirst({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      });
      if (!defaultType) {
        throw new Error("Aucun type client actif. Configurez ref_client_type avant la création rapide.");
      }

      const client = await ctx.prisma.client.create({
        data: {
          name: input.name,
          phone: input.phone ?? null,
          organizationId: ctx.organizationId,
          clientTypeId: defaultType.id,
          isActive: true,
        },
      });

      return { id: client.id, label: client.name };
    }),

  createSite: protectedProcedure
    .input(
      z
        .object({
          name: z.string().min(1, "Nom obligatoire"),
          address: z.string().optional(),
        })
        .strict(),
    )
    .mutation(async ({ ctx, input }) => {
      const defaultType = await ctx.prisma.refSiteType.findFirst({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      });
      if (!defaultType) {
        throw new Error("Aucun type site actif. Configurez ref_site_type avant la création rapide.");
      }

      const site = await ctx.prisma.site.create({
        data: {
          name: input.name,
          address: input.address ?? null,
          organizationId: ctx.organizationId,
          siteTypeId: defaultType.id,
          isActive: true,
        },
      });

      return { id: site.id, label: site.name };
    }),
});
