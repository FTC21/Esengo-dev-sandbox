import { z } from "zod";
import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// incident_reported — no T12 payload (entity created via §3.1)
export const incidentReportedPayloadSchema = z
  .object({})
  .merge(baseIngestionSchema);
export type IncidentReportedPayload = z.infer<typeof incidentReportedPayloadSchema>;

// incident_investigation_started — §3.2: investigatorNotes free-text
export const incidentInvestigationPayloadSchema = z
  .object({
    investigatorNotes: z.string().max(2000).optional(),
  })
  .merge(baseIngestionSchema);
export type IncidentInvestigationPayload = z.infer<
  typeof incidentInvestigationPayloadSchema
>;

// incident_blocked — §3.2: blockedReasonCategory free-text
export const incidentBlockedPayloadSchema = z
  .object({
    blockedReasonCategory: z.string({
      error: "La raison de blocage est requise.",
    }),
    escalationRequired: z.boolean().default(false),
  })
  .merge(baseIngestionSchema);
export type IncidentBlockedPayload = z.infer<typeof incidentBlockedPayloadSchema>;

// incident_resolved
export const incidentResolvedPayloadSchema = z
  .object({
    resolutionDescription: z
      .string({
        error: "La description de résolution est requise.",
      })
      .max(2000),
    estimatedLossValue: z.number().min(0).optional(),
  })
  .merge(baseIngestionSchema);
export type IncidentResolvedPayload = z.infer<typeof incidentResolvedPayloadSchema>;

// incident_closed
export const incidentClosedPayloadSchema = z
  .object({
    closureValidationStatus: z.enum(["validated", "pending_review"], {
      error: () => "Le statut de validation est requis.",
    }),
  })
  .merge(baseIngestionSchema);
export type IncidentClosedPayload = z.infer<typeof incidentClosedPayloadSchema>;

// incident_reopened
export const incidentReopenedPayloadSchema = z
  .object({
    reopenReason: z
      .string()
      .min(1, "Le motif de réouverture est requis.")
      .max(1000),
  })
  .merge(baseIngestionSchema);
export type IncidentReopenedPayload = z.infer<typeof incidentReopenedPayloadSchema>;

// Submit schemas
export const submitIncidentReportedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
});
export const submitIncidentInvestigationStartedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: incidentInvestigationPayloadSchema,
});
export const submitIncidentBlockedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: incidentBlockedPayloadSchema,
});
export const submitIncidentResolvedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: incidentResolvedPayloadSchema,
});
export const submitIncidentClosedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: incidentClosedPayloadSchema,
});
export const submitIncidentReopenedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: incidentReopenedPayloadSchema,
});
