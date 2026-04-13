// src/modules/workflow/router.ts
//
// Workflow tRPC procedures — available transitions query.
// Authority: WB3 §4.1.8

import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/trpc/init";
import { getAvailableTransitions, loadActiveTemplate } from "./engine";

export const workflowRouter = createTRPCRouter({
  /**
   * Returns transitions available from the entity's current state
   * that the current user has permission to execute.
   * "Potentially available" — guards depending on payload are NOT
   * evaluated here; they are listed for UI pre-information.
   */
  getAvailableTransitions: protectedProcedure
    .input(
      z.object({
        entityType: z.enum(["task", "incident", "lead", "opportunity"]),
        entityId: z.string().min(1),
      }),
    )
    .query(async ({ ctx, input }) => {
      let entity: { status: string; workflowTemplateId: string | null } | null =
        null;

      switch (input.entityType) {
        case "task": {
          const found = await ctx.prisma.task.findFirst({
            where: { id: input.entityId, organizationId: ctx.organizationId },
            select: { status: true, workflowTemplateId: true },
          });
          entity = found
            ? {
                status: found.status,
                workflowTemplateId: found.workflowTemplateId,
              }
            : null;
          break;
        }
        case "incident": {
          const found = await ctx.prisma.incident.findFirst({
            where: { id: input.entityId, organizationId: ctx.organizationId },
            select: { status: true, workflowTemplateId: true },
          });
          entity = found
            ? {
                status: found.status,
                workflowTemplateId: found.workflowTemplateId,
              }
            : null;
          break;
        }
        case "lead": {
          const found = await ctx.prisma.lead.findFirst({
            where: { id: input.entityId, organizationId: ctx.organizationId },
            select: { status: true, workflowTemplateId: true },
          });
          entity = found
            ? {
                status: found.status,
                workflowTemplateId: found.workflowTemplateId,
              }
            : null;
          break;
        }
        case "opportunity": {
          const found = await ctx.prisma.opportunity.findFirst({
            where: { id: input.entityId, organizationId: ctx.organizationId },
            select: { status: true, workflowTemplateId: true },
          });
          entity = found
            ? {
                status: found.status,
                workflowTemplateId: found.workflowTemplateId,
              }
            : null;
          break;
        }
      }

      if (!entity) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Entite introuvable.",
        });
      }

      if (!entity.workflowTemplateId) {
        return [];
      }

      const template = await loadActiveTemplate(entity.workflowTemplateId);
      return getAvailableTransitions(
        template.transitions,
        entity.status,
        ctx.permissions,
      );
    }),
});
