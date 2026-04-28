import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, mergeRouters, protectedProcedure } from "@/server/trpc/init";
import { ingestEvent } from "@/modules/capture/service";
import { assetRouter } from "@/modules/capture/asset-router";
import { clientRouter } from "@/modules/capture/client-router";
import { incidentRouter } from "@/modules/capture/incident-router";
import { leadRouter } from "@/modules/capture/lead-router";
import { opportunityRouter } from "@/modules/capture/opportunity-router";
import { projectRouter } from "@/modules/capture/project-router";
import { siteRouter } from "@/modules/capture/site-router";
import { taskRouter } from "@/modules/capture/task-router";
import { entityTypeEnum, eventInputSchema } from "@/shared/schemas";
import { attendanceCheckedOutPayloadSchema } from "@/shared/schemas/events/attendance";
import { assetUsageRecordedPayloadSchema } from "@/shared/schemas/events/asset-usage";
import { clientInteractionLoggedPayloadSchema } from "@/shared/schemas/events/client-interaction";
import {
  incidentBlockedPayloadSchema,
  incidentClosedPayloadSchema,
  incidentInvestigationPayloadSchema,
  incidentReopenedPayloadSchema,
  incidentResolvedPayloadSchema,
} from "@/shared/schemas/events/incident";
import {
  leadDisqualifiedPayloadSchema,
  leadQualifiedPayloadSchema,
} from "@/shared/schemas/events/lead";
import {
  opportunityClosedLostPayloadSchema,
  opportunityClosedWonPayloadSchema,
  opportunityProposalPayloadSchema,
} from "@/shared/schemas/events/opportunity";
import { projectUpdateSubmittedPayloadSchema } from "@/shared/schemas/events/project-update";
import {
  taskBlockedPayloadSchema,
  taskCompletedPayloadSchema,
  taskPausedPayloadSchema,
  taskReopenedPayloadSchema,
  taskResumedPayloadSchema,
  taskUpdatedPayloadSchema,
} from "@/shared/schemas/events/task";

// Cached default reference IDs - resolved once, reused across all requests.
let cachedDefaults: { activityTypeId: string; statusId: string } | null = null;

async function getDefaultRefs(prisma: typeof import("@/lib/prisma").prisma) {
  if (cachedDefaults) {
    return cachedDefaults;
  }

  const [activityType, status] = await Promise.all([
    prisma.refActivityType.findFirst({
      where: { handle: "administrative", isActive: true },
      select: { id: true },
    }),
    prisma.refStatus.findFirst({
      where: { handle: "active", isActive: true },
      select: { id: true },
    }),
  ]);

  if (!activityType || !status) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Configuration des references d'evenement introuvable.",
    });
  }

  cachedDefaults = { activityTypeId: activityType.id, statusId: status.id };
  return cachedDefaults;
}

const tier2BaseInputSchema = z.object({
  activityTypeId: z.string({ error: "Le type d'activité est requis." }),
  departmentId: z.string({ error: "Le département est requis." }),
  teamId: z.string().optional(),
  statusId: z.string({ error: "Le statut est requis." }),
  eventTimestamp: z.iso.datetime({
    error: "Format de date invalide. Utilisez ISO 8601.",
  }),
  entityId: z.string({ error: "L'identifiant de l'entité est requis." }),
  timezoneOffset: z.string().optional(),
  sessionId: z.string().optional(),
  deviceId: z.string().optional(),
  clientIpAddress: z.string().optional(),
  languageCode: z.string().optional(),
  notesInternal: z.string().optional(),
});

const tier2WorkforceBaseInputSchema = z.object({
  eventTimestamp: z.iso.datetime({
    error: "Format de date invalide. Utilisez ISO 8601.",
  }),
  timezoneOffset: z.string().optional(),
  sessionId: z.string().optional(),
  deviceId: z.string().optional(),
  clientIpAddress: z.string().optional(),
  languageCode: z.string().optional(),
  notesInternal: z.string().optional(),
});

const tier1ClientInputSchema = z.object({
  eventTimestamp: z.iso.datetime({
    error: "Format de date invalide. Utilisez ISO 8601.",
  }),
  timezoneOffset: z.string().optional(),
  sessionId: z.string().optional(),
  deviceId: z.string().optional(),
  clientIpAddress: z.string().optional(),
  languageCode: z.string().optional(),
  notesInternal: z.string().optional(),
});

const tier2TaskInputSchema = z.object({
  entityId: z.string({ error: "L'identifiant de l'entite est requis." }),
  eventTimestamp: z.iso.datetime({
    error: "Format de date invalide. Utilisez ISO 8601.",
  }),
  timezoneOffset: z.string().optional(),
  languageCode: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

const eventsRouter = createTRPCRouter({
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

  submitTaskCreated: protectedProcedure
    .input(tier2BaseInputSchema)
    .mutation(async ({ ctx, input }) =>
      ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId ?? null,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_created",
          sourceModuleHandle: "operational_task_execution",
          entityType: "task",
        },
      ),
    ),
  submitTaskStarted: protectedProcedure
    .input(tier2TaskInputSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.task.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "active" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tache introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_started",
          sourceModuleHandle: "operational_task_execution",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "task",
        },
      );
    }),
  submitTaskPaused: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: taskPausedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.task.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "paused" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tache introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_paused",
          sourceModuleHandle: "operational_task_execution",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "task",
        },
      );
    }),
  submitTaskResumed: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: taskResumedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.task.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "active" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tache introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_resumed",
          sourceModuleHandle: "operational_task_execution",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "task",
        },
      );
    }),
  submitTaskBlocked: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: taskBlockedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.task.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "blocked" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tache introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_blocked",
          sourceModuleHandle: "operational_task_execution",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "task",
        },
      );
    }),
  submitTaskUpdated: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: taskUpdatedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const taskCount = await ctx.prisma.task.count({
        where: { id: input.entityId, organizationId: ctx.organizationId },
      });

      if (taskCount === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tache introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_updated",
          sourceModuleHandle: "operational_task_execution",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "task",
        },
      );
    }),
  submitTaskCompleted: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: taskCompletedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.task.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "completed" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tache introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_completed",
          sourceModuleHandle: "operational_task_execution",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "task",
        },
      );
    }),
  submitTaskReopened: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: taskReopenedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.task.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "reopened" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Tache introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "task_reopened",
          sourceModuleHandle: "operational_task_execution",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "task",
        },
      );
    }),

  submitAttendanceCheckIn: protectedProcedure
    .input(tier2WorkforceBaseInputSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const [defaultActivityType, defaultStatus] = await Promise.all([
        ctx.prisma.refActivityType.findFirst({
          where: { handle: "administrative", isActive: true },
          select: { id: true },
        }),
        ctx.prisma.refStatus.findFirst({
          where: { handle: "active", isActive: true },
          select: { id: true },
        }),
      ]);

      if (!defaultActivityType || !defaultStatus) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Configuration des references d'evenement introuvable.",
        });
      }

      try {
        return await ingestEvent(
          {
            prisma: ctx.prisma,
            organizationId: ctx.organizationId,
            userId: ctx.userId,
            departmentId: ctx.departmentId ?? null,
            teamId: ctx.teamId ?? null,
          },
          {
            ...input,
            activityTypeId: defaultActivityType.id,
            statusId: defaultStatus.id,
            departmentId: ctx.departmentId,
            teamId: ctx.teamId ?? undefined,
            eventHandle: "attendance_checked_in",
            sourceModuleHandle: "attendance_workforce_tracking",
            entityType: "workforce",
          },
        );
      } catch (error) {
        // Temporary debug — remove after fixing.
        console.error("ATTENDANCE CHECK-IN ERROR:", error);
        throw error;
      }
    }),
  submitAttendanceCheckOut: protectedProcedure
    .input(
      tier2WorkforceBaseInputSchema.extend({
        payload: attendanceCheckedOutPayloadSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const [defaultActivityType, defaultStatus] = await Promise.all([
        ctx.prisma.refActivityType.findFirst({
          where: { handle: "administrative", isActive: true },
          select: { id: true },
        }),
        ctx.prisma.refStatus.findFirst({
          where: { handle: "active", isActive: true },
          select: { id: true },
        }),
      ]);

      if (!defaultActivityType || !defaultStatus) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Configuration des references d'evenement introuvable.",
        });
      }

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId ?? null,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          activityTypeId: defaultActivityType.id,
          statusId: defaultStatus.id,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          eventHandle: "attendance_checked_out",
          sourceModuleHandle: "attendance_workforce_tracking",
          entityType: "workforce",
        },
      );
    }),

  submitIncidentReported: protectedProcedure
    .input(tier2BaseInputSchema)
    .mutation(async ({ ctx, input }) =>
      ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId ?? null,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "incident_reported",
          sourceModuleHandle: "incident_issue_reporting",
          entityType: "incident",
        },
      ),
    ),
  submitIncidentInvestigationStarted: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: incidentInvestigationPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.incident.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "under_investigation" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "incident_investigation_started",
          sourceModuleHandle: "incident_issue_reporting",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "incident",
        },
      );
    }),
  submitIncidentBlocked: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: incidentBlockedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.incident.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "blocked" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "incident_blocked",
          sourceModuleHandle: "incident_issue_reporting",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "incident",
        },
      );
    }),
  submitIncidentResolved: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: incidentResolvedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.incident.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "resolved" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "incident_resolved",
          sourceModuleHandle: "incident_issue_reporting",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "incident",
        },
      );
    }),
  submitIncidentClosed: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: incidentClosedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.incident.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "closed" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "incident_closed",
          sourceModuleHandle: "incident_issue_reporting",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "incident",
        },
      );
    }),
  submitIncidentReopened: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: incidentReopenedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.incident.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "reopened" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "incident_reopened",
          sourceModuleHandle: "incident_issue_reporting",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "incident",
        },
      );
    }),

  submitLeadCreated: protectedProcedure
    .input(tier2BaseInputSchema)
    .mutation(async ({ ctx, input }) =>
      ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId ?? null,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "lead_created",
          sourceModuleHandle: "lead_opportunity_tracking",
          entityType: "lead",
        },
      ),
    ),
  submitLeadQualified: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: leadQualifiedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.lead.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "qualified" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Prospect introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "lead_qualified",
          sourceModuleHandle: "lead_opportunity_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "lead",
        },
      );
    }),
  submitLeadDisqualified: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: leadDisqualifiedPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.lead.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "disqualified" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Prospect introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "lead_disqualified",
          sourceModuleHandle: "lead_opportunity_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "lead",
        },
      );
    }),

  submitOpportunityEvaluationStarted: protectedProcedure
    .input(tier2TaskInputSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.opportunity.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "evaluation" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Opportunite introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "opportunity_evaluation_started",
          sourceModuleHandle: "lead_opportunity_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "opportunity",
        },
      );
    }),
  submitOpportunityProposalSubmitted: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: opportunityProposalPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.opportunity.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "proposal" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Opportunite introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "opportunity_proposal_submitted",
          sourceModuleHandle: "lead_opportunity_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "opportunity",
        },
      );
    }),
  submitOpportunityNegotiationStarted: protectedProcedure
    .input(tier2TaskInputSchema)
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.opportunity.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "negotiation" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Opportunite introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "opportunity_negotiation_started",
          sourceModuleHandle: "lead_opportunity_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "opportunity",
        },
      );
    }),
  submitOpportunityClosedWon: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: opportunityClosedWonPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.opportunity.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "closed_won" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Opportunite introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "opportunity_closed_won",
          sourceModuleHandle: "lead_opportunity_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "opportunity",
        },
      );
    }),
  submitOpportunityClosedLost: protectedProcedure
    .input(tier2TaskInputSchema.extend({ payload: opportunityClosedLostPayloadSchema }))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const updateResult = await ctx.prisma.opportunity.updateMany({
        where: { id: input.entityId, organizationId: ctx.organizationId },
        data: { status: "closed_lost" },
      });
      if (updateResult.count === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Opportunite introuvable.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "opportunity_closed_lost",
          sourceModuleHandle: "lead_opportunity_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
          entityType: "opportunity",
        },
      );
    }),

  submitClientInteraction: protectedProcedure
    .input(tier1ClientInputSchema.and(clientInteractionLoggedPayloadSchema))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "client_interaction_logged",
          sourceModuleHandle: "client_interaction_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
        },
      );
    }),
  submitProjectUpdate: protectedProcedure
    .input(tier1ClientInputSchema.and(projectUpdateSubmittedPayloadSchema))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "project_update_submitted",
          sourceModuleHandle: "project_initiative_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
        },
      );
    }),
  submitAssetUsage: protectedProcedure
    .input(tier1ClientInputSchema.and(assetUsageRecordedPayloadSchema))
    .mutation(async ({ ctx, input }) => {
      if (!ctx.departmentId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Aucun departement associe a votre compte.",
        });
      }

      const defaults = await getDefaultRefs(ctx.prisma);

      return ingestEvent(
        {
          prisma: ctx.prisma,
          organizationId: ctx.organizationId,
          userId: ctx.userId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? null,
        },
        {
          ...input,
          eventHandle: "asset_usage_recorded",
          sourceModuleHandle: "resource_asset_usage_tracking",
          activityTypeId: defaults.activityTypeId,
          statusId: defaults.statusId,
          departmentId: ctx.departmentId,
          teamId: ctx.teamId ?? undefined,
        },
      );
    }),
  listMyRecentInteractions: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).default(10),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.clientEvent.findMany({
        where: {
          organizationId: ctx.organizationId,
          userId: ctx.userId,
        },
        orderBy: { eventTimestamp: "desc" },
        take: input.limit,
        select: {
          id: true,
          eventTimestamp: true,
          interactionType: true,
          interactionSubject: true,
          interactionNotes: true,
          sentimentScore: true,
          followUpRequired: true,
          followUpDate: true,
          client: { select: { name: true } },
        },
      }),
    ),
  listMyRecentAssetUsage: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).default(10),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.assetEvent.findMany({
        where: {
          organizationId: ctx.organizationId,
          userId: ctx.userId,
        },
        orderBy: { eventTimestamp: "desc" },
        take: input.limit,
        select: {
          id: true,
          eventTimestamp: true,
          quantityUsed: true,
          wastePercentage: true,
          asset: { select: { name: true } },
        },
      }),
    ),
  listMyRecentProjectUpdates: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).default(10),
      }),
    )
    .query(async ({ ctx, input }) =>
      ctx.prisma.projectEvent.findMany({
        where: {
          organizationId: ctx.organizationId,
          userId: ctx.userId,
        },
        orderBy: { eventTimestamp: "desc" },
        take: input.limit,
        select: {
          id: true,
          eventTimestamp: true,
          completionPercentage: true,
          progressStatusRag: true,
          progressNotes: true,
          project: { select: { name: true } },
        },
      }),
    ),
});

export const captureRouter = mergeRouters(
  eventsRouter,
  assetRouter,
  clientRouter,
  incidentRouter,
  leadRouter,
  opportunityRouter,
  projectRouter,
  siteRouter,
  taskRouter,
);
