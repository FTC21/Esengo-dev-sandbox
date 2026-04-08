import { z } from "zod";

import { assetUsageRecordedPayloadSchema } from "@/shared/schemas/events/asset-usage";
import {
  attendanceCheckedInPayloadSchema,
  attendanceCheckedOutPayloadSchema,
} from "@/shared/schemas/events/attendance";
import { clientInteractionLoggedPayloadSchema } from "@/shared/schemas/events/client-interaction";
import {
  dataCorrectedPayloadSchema,
  validationFailedPayloadSchema,
  validationPassedPayloadSchema,
} from "@/shared/schemas/events/governance";
import {
  incidentBlockedPayloadSchema,
  incidentClosedPayloadSchema,
  incidentInvestigationStartedPayloadSchema,
  incidentReopenedPayloadSchema,
  incidentReportedPayloadSchema,
  incidentResolvedPayloadSchema,
} from "@/shared/schemas/events/incident";
import {
  leadCreatedPayloadSchema,
  leadDisqualifiedPayloadSchema,
  leadQualifiedPayloadSchema,
} from "@/shared/schemas/events/lead";
import {
  opportunityClosedLostPayloadSchema,
  opportunityClosedWonPayloadSchema,
  opportunityEvaluationStartedPayloadSchema,
  opportunityNegotiationStartedPayloadSchema,
  opportunityProposalSubmittedPayloadSchema,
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

export const eventHandleEnum = z.enum([
  "task_created",
  "task_started",
  "task_paused",
  "task_resumed",
  "task_blocked",
  "task_updated",
  "task_completed",
  "task_reopened",
  "attendance_checked_in",
  "attendance_checked_out",
  "incident_reported",
  "incident_investigation_started",
  "incident_blocked",
  "incident_resolved",
  "incident_closed",
  "incident_reopened",
  "client_interaction_logged",
  "lead_created",
  "lead_qualified",
  "lead_disqualified",
  "opportunity_evaluation_started",
  "opportunity_proposal_submitted",
  "opportunity_negotiation_started",
  "opportunity_closed_won",
  "opportunity_closed_lost",
  "project_update_submitted",
  "asset_usage_recorded",
  "workflow_state_changed",
  "validation_failed",
  "validation_passed",
  "data_corrected",
], { error: () => "Type d'événement non reconnu." });

export const sourceModuleHandleEnum = z.enum([
  "operational_task_execution",
  "attendance_workforce_tracking",
  "incident_issue_reporting",
  "client_interaction_tracking",
  "lead_opportunity_tracking",
  "project_initiative_tracking",
  "resource_asset_usage_tracking",
  "workflow_state_transition",
  "data_quality_monitoring",
], { error: () => "Module source non reconnu." });

export const entityTypeEnum = z.enum([
  "task",
  "incident",
  "lead",
  "opportunity",
  "workforce",
  "governance",
], { error: () => "Type d'entité non reconnu." });

export const recordStatusEnum = z.enum([
  "active",
  "archived",
  "cancelled",
  "logically_deleted",
  "quarantined",
], { error: () => "Statut d'enregistrement non reconnu." });

export const sourceAppEnum = z.enum([
  "web_portal",
  "mobile_app",
  "tablet_app",
  "API",
  "bulk_import",
  "internal_system",
  "system_automation",
], { error: () => "Application source non reconnue." });

export const baseIngestionSchema = z.object({
  sessionId: z.string().max(255).optional(),
  deviceId: z.string().max(255).optional(),
  clientIpAddress: z.string().optional(),
  timezoneOffset: z
    .string()
    .regex(/^[+-]\d{2}:\d{2}$/, {
      message: "Format attendu : +HH:MM ou -HH:MM.",
    })
    .optional(),
  languageCode: z
    .string()
    .length(2, {
      message: "Le code langue doit contenir exactement 2 caractères (ex: fr, en).",
    })
    .optional(),
  notesInternal: z
    .string()
    .max(2000, {
      message: "Les notes internes ne peuvent pas dépasser 2000 caractères.",
    })
    .optional(),
});

export const eventInputSchema = z
  .object({
    eventHandle: eventHandleEnum,
    activityTypeId: z.string({ error: "Le type d'activité est requis." }),
    sourceModuleHandle: sourceModuleHandleEnum,
    departmentId: z.string({ error: "Le département est requis." }),
    teamId: z.string().optional(),
    statusId: z.string({ error: "Le statut est requis." }),
    workflowStatusId: z.string().optional(),
    eventTimestamp: z.iso.datetime({
      error: "Format de date invalide. Utilisez ISO 8601.",
    }),
    valueNumeric: z.number().optional(),
    unitId: z.string().optional(),
    valueText: z.string().max(2000).optional(),
  })
  .merge(baseIngestionSchema);

export type EventInput = z.infer<typeof eventInputSchema>;

// ═══ STAGE 3: PERSISTENCE-READY (used internally by ingestion pipeline) ═══
export const eventPersistenceSchema = eventInputSchema.extend({
  id: z.string().uuid(),
  organizationId: z.string(),
  userId: z.string(),
  createdByUserId: z.string().optional(),
  eventDate: z.date(),
  recordStatus: recordStatusEnum,
  sourceApp: sourceAppEnum,
  createdAt: z.date(),
});

export type EventPersistence = z.infer<typeof eventPersistenceSchema>;

export const dateRangeSchema = z
  .object({
    dateFrom: z.iso.date({ error: "Date de début invalide." }),
    dateTo: z.iso.date({ error: "Date de fin invalide." }),
  })
  .refine((data) => data.dateFrom <= data.dateTo, {
    message: "La date de début doit précéder la date de fin.",
  });

export interface EventSchemaResolution {
  surface: "payload" | "root";
  schema: z.ZodType;
}

const eventSchemaMap: Record<string, EventSchemaResolution | null> = {
  task_created: null,
  task_started: null,
  task_paused: { surface: "payload", schema: taskPausedPayloadSchema },
  task_resumed: { surface: "payload", schema: taskResumedPayloadSchema },
  task_blocked: { surface: "payload", schema: taskBlockedPayloadSchema },
  task_updated: { surface: "payload", schema: taskUpdatedPayloadSchema },
  task_completed: { surface: "payload", schema: taskCompletedPayloadSchema },
  task_reopened: { surface: "payload", schema: taskReopenedPayloadSchema },
  attendance_checked_in: { surface: "payload", schema: attendanceCheckedInPayloadSchema },
  attendance_checked_out: { surface: "payload", schema: attendanceCheckedOutPayloadSchema },
  incident_reported: { surface: "payload", schema: incidentReportedPayloadSchema },
  incident_investigation_started: {
    surface: "payload",
    schema: incidentInvestigationStartedPayloadSchema,
  },
  incident_blocked: { surface: "payload", schema: incidentBlockedPayloadSchema },
  incident_resolved: { surface: "payload", schema: incidentResolvedPayloadSchema },
  incident_closed: { surface: "payload", schema: incidentClosedPayloadSchema },
  incident_reopened: { surface: "payload", schema: incidentReopenedPayloadSchema },
  lead_created: { surface: "payload", schema: leadCreatedPayloadSchema },
  lead_qualified: { surface: "payload", schema: leadQualifiedPayloadSchema },
  lead_disqualified: { surface: "payload", schema: leadDisqualifiedPayloadSchema },
  opportunity_evaluation_started: {
    surface: "payload",
    schema: opportunityEvaluationStartedPayloadSchema,
  },
  opportunity_proposal_submitted: {
    surface: "payload",
    schema: opportunityProposalSubmittedPayloadSchema,
  },
  opportunity_negotiation_started: {
    surface: "payload",
    schema: opportunityNegotiationStartedPayloadSchema,
  },
  opportunity_closed_won: { surface: "payload", schema: opportunityClosedWonPayloadSchema },
  opportunity_closed_lost: { surface: "payload", schema: opportunityClosedLostPayloadSchema },
  project_update_submitted: { surface: "root", schema: projectUpdateSubmittedPayloadSchema },
  client_interaction_logged: { surface: "root", schema: clientInteractionLoggedPayloadSchema },
  asset_usage_recorded: { surface: "root", schema: assetUsageRecordedPayloadSchema },
  workflow_state_changed: null,
  validation_failed: { surface: "payload", schema: validationFailedPayloadSchema },
  validation_passed: { surface: "payload", schema: validationPassedPayloadSchema },
  data_corrected: { surface: "payload", schema: dataCorrectedPayloadSchema },
};

export function resolveEventSchema(eventHandle: string): EventSchemaResolution | null {
  return eventSchemaMap[eventHandle] ?? null;
}
