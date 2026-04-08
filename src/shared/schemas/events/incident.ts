import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";

export const incidentReportedPayloadSchema = z
  .object({
    incidentId: z.uuid({ error: "L'identifiant de l'incident est requis." }),
    severityLevel: z.enum(["low", "medium", "high", "critical"], {
      error: "Le niveau de sévérité est invalide.",
    }),
    incidentCategory: z.enum(["maintenance", "security", "safety", "compliance", "operational"], {
      error: "La catégorie d'incident est invalide.",
    }),
    incidentDescription: z
      .string()
      .min(10, "La description de l'incident doit contenir au moins 10 caractères.")
      .max(2000, "La description de l'incident ne peut pas dépasser 2000 caractères."),
    incidentPhotoAttachment: z.url("Le lien de la pièce jointe est invalide.").optional(),
  })
  .merge(baseIngestionSchema);
export type IncidentReportedPayload = z.infer<typeof incidentReportedPayloadSchema>;

export const incidentInvestigationStartedPayloadSchema = z
  .object({
    incidentId: z.uuid({ error: "L'identifiant de l'incident est requis." }),
    investigationStartTimestamp: z.iso.datetime({ error: "La date de début d'enquête est invalide." }),
    assignedInvestigatorId: z.uuid({ error: "L'identifiant de l'enquêteur est requis." }),
  })
  .merge(baseIngestionSchema);
export type IncidentInvestigationStartedPayload = z.infer<typeof incidentInvestigationStartedPayloadSchema>;

export const incidentBlockedPayloadSchema = z
  .object({
    incidentId: z.uuid({ error: "L'identifiant de l'incident est requis." }),
    blockTimestamp: z.iso.datetime({ error: "La date de blocage est invalide." }),
    blockedReasonCategory: z.enum(["resource_gap", "dependency", "external_constraint", "approval_pending"], {
      error: "La catégorie de blocage est invalide.",
    }),
    escalationRequired: z.boolean().optional(),
  })
  .merge(baseIngestionSchema);
export type IncidentBlockedPayload = z.infer<typeof incidentBlockedPayloadSchema>;

export const incidentResolvedPayloadSchema = z
  .object({
    incidentId: z.uuid({ error: "L'identifiant de l'incident est requis." }),
    resolutionTimestamp: z.iso.datetime({ error: "La date de résolution est invalide." }),
    resolutionDescription: z
      .string()
      .min(10, "La description de résolution doit contenir au moins 10 caractères.")
      .max(2000, "La description de résolution ne peut pas dépasser 2000 caractères."),
    estimatedLossValue: z.number().nonnegative().optional(),
  })
  .merge(baseIngestionSchema);
export type IncidentResolvedPayload = z.infer<typeof incidentResolvedPayloadSchema>;

export const incidentClosedPayloadSchema = z
  .object({
    incidentId: z.uuid({ error: "L'identifiant de l'incident est requis." }),
    closureTimestamp: z.iso.datetime({ error: "La date de clôture est invalide." }),
    closureValidationStatus: z.enum(["validated", "requires_review"], {
      error: "Le statut de validation de clôture est invalide.",
    }),
  })
  .merge(baseIngestionSchema);
export type IncidentClosedPayload = z.infer<typeof incidentClosedPayloadSchema>;

export const incidentReopenedPayloadSchema = z
  .object({
    incidentId: z.uuid({ error: "L'identifiant de l'incident est requis." }),
    reopenTimestamp: z.iso.datetime({ error: "La date de réouverture est invalide." }),
    reopenReason: z
      .string()
      .min(1, "Le motif de réouverture est requis.")
      .max(1000, "Le motif de réouverture ne peut pas dépasser 1000 caractères."),
  })
  .merge(baseIngestionSchema);
export type IncidentReopenedPayload = z.infer<typeof incidentReopenedPayloadSchema>;
