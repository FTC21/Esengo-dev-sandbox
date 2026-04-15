import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { PERMISSION } from "@/shared/constants/permissions";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";

const PLATFORM_ORG_ID = "cmo018d15003xqwubki1a7oks";

const REF_MODELS = {
  refStatus: "refStatus",
  refWorkflowStatus: "refWorkflowStatus",
  refPriority: "refPriority",
  refActivityType: "refActivityType",
  refCountry: "refCountry",
  refCurrency: "refCurrency",
  refUnit: "refUnit",
  refDepartmentType: "refDepartmentType",
  refClientType: "refClientType",
  refSiteType: "refSiteType",
  refAssetType: "refAssetType",
} as const;

const refTableHandleSchema = z.enum(Object.keys(REF_MODELS) as [keyof typeof REF_MODELS, ...Array<keyof typeof REF_MODELS>]);

function assertManageRefData(permissions: string[] | undefined): void {
  if (!permissions?.includes(PERMISSION.MANAGE_REFERENCE_DATA)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Acces reserve aux gestionnaires de donnees de reference.",
    });
  }
}

function assertPlatformScope(organizationId: string): void {
  if (organizationId !== PLATFORM_ORG_ID) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Modification reservee a la plateforme BIS.",
    });
  }
}

export const refDataRouter = createTRPCRouter({
  getRefValues: protectedProcedure
    .input(z.object({ tableHandle: refTableHandleSchema }))
    .query(async ({ ctx, input }) => {
      const model = ctx.prisma[input.tableHandle] as {
        findMany: (args: unknown) => Promise<unknown>;
      };

      return model.findMany({
        where: { isActive: true },
        orderBy: { labelFr: "asc" },
      });
    }),

  adminList: protectedProcedure
    .input(z.object({ tableHandle: refTableHandleSchema }))
    .query(async ({ ctx, input }) => {
      assertManageRefData(ctx.permissions);

      const model = ctx.prisma[input.tableHandle] as {
        findMany: (args: unknown) => Promise<unknown>;
      };
      return model.findMany({ orderBy: { labelFr: "asc" } });
    }),

  adminCreate: protectedProcedure
    .input(
      z.object({
        tableHandle: refTableHandleSchema,
        data: z.object({
          handle: z.string().min(1),
          labelFr: z.string().min(1),
          labelEn: z.string().min(1),
          description: z.string().optional(),
          sortOrder: z.number().int().optional(),
        }),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      assertManageRefData(ctx.permissions);
      assertPlatformScope(ctx.organizationId);

      const model = ctx.prisma[input.tableHandle] as {
        create: (args: unknown) => Promise<unknown>;
      };
      return model.create({
        data: {
          ...input.data,
          isActive: true,
          sortOrder: input.data.sortOrder ?? 0,
        },
      });
    }),

  adminUpdate: protectedProcedure
    .input(
      z.object({
        tableHandle: refTableHandleSchema,
        id: z.string().min(1),
        data: z.object({
          labelFr: z.string().min(1).optional(),
          labelEn: z.string().min(1).optional(),
          description: z.string().optional(),
          sortOrder: z.number().int().optional(),
          isActive: z.boolean().optional(),
        }),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      assertManageRefData(ctx.permissions);
      assertPlatformScope(ctx.organizationId);

      const model = ctx.prisma[input.tableHandle] as {
        update: (args: unknown) => Promise<unknown>;
      };
      return model.update({
        where: { id: input.id },
        data: input.data,
      });
    }),
});
