import { z } from "zod";
import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";

export const eventHandleEnum = z.enum(
  [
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
  ],
  { error: () => "Type d'événement non reconnu." },
);

export const sourceModuleHandleEnum = z.enum(
  [
    "operational_task_execution",
    "attendance_workforce_tracking",
    "incident_issue_reporting",
    "client_interaction_tracking",
    "lead_opportunity_tracking",
    "project_initiative_tracking",
    "resource_asset_usage_tracking",
    "workflow_state_transition",
    "data_quality_monitoring",
  ],
  { error: () => "Module source non reconnu." },
);

export const entityTypeEnum = z.enum(
  ["task", "incident", "lead", "opportunity", "workforce", "governance"],
  { error: () => "Type d'entité non reconnu." },
);

export const recordStatusEnum = z.enum(
  ["active", "archived", "cancelled", "logically_deleted", "quarantined"],
  { error: () => "Statut d'enregistrement non reconnu." },
);

export const sourceAppEnum = z.enum(
  [
    "web_portal",
    "mobile_app",
    "tablet_app",
    "API",
    "bulk_import",
    "internal_system",
    "system_automation",
  ],
  { error: () => "Application source non reconnue." },
);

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
