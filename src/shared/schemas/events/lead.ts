import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";

export const leadCreatedPayloadSchema = z
  .object({
    leadId: z.uuid({ error: "L'identifiant du lead est requis." }),
    sourceChannel: z.enum(["referral", "website", "cold_call", "social_media", "walk_in"], {
      error: "Le canal de source est invalide.",
    }),
    estimatedDealValue: z.number().nonnegative().optional(),
    probabilityPercentage: z.number().min(0).max(100).optional(),
    leadNotes: z.string().max(2000, "Les notes du lead ne peuvent pas dépasser 2000 caractères.").optional(),
  })
  .merge(baseIngestionSchema);
export type LeadCreatedPayload = z.infer<typeof leadCreatedPayloadSchema>;

export const leadQualifiedPayloadSchema = z
  .object({
    leadId: z.uuid({ error: "L'identifiant du lead est requis." }),
    qualificationTimestamp: z.iso.datetime({ error: "La date de qualification est invalide." }),
    qualificationCriteriaMet: z
      .string()
      .min(1, "Les critères de qualification sont requis.")
      .max(1000, "Les critères de qualification ne peuvent pas dépasser 1000 caractères."),
  })
  .merge(baseIngestionSchema);
export type LeadQualifiedPayload = z.infer<typeof leadQualifiedPayloadSchema>;

export const leadDisqualifiedPayloadSchema = z
  .object({
    leadId: z.uuid({ error: "L'identifiant du lead est requis." }),
    disqualificationReason: z.enum(["budget", "timing", "scope", "competitor", "unresponsive"], {
      error: "Le motif de disqualification est invalide.",
    }),
    disqualificationNotes: z
      .string()
      .max(1000, "Les notes de disqualification ne peuvent pas dépasser 1000 caractères.")
      .optional(),
  })
  .merge(baseIngestionSchema);
export type LeadDisqualifiedPayload = z.infer<typeof leadDisqualifiedPayloadSchema>;
