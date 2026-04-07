import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";
import { ingestEvent } from "@/modules/capture/service";
import { entityTypeEnum, eventInputSchema } from "@/shared/schemas";

export const captureRouter = createTRPCRouter({
  submitEvent: protectedProcedure
    .input(
      eventInputSchema.extend({
        entityType: entityTypeEnum.optional(),
        entityId: z.string().optional(),
        payload: z.record(z.string(), z.unknown()).optional(),
        sourceApp: z.string().default("web_portal"),
        projectId: z.string().optional(),
        clientId: z.string().optional(),
        assetId: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId ?? null,
          teamId: ctx.teamId ?? null,
        },
        input,
      ),
    ),
});
