import { z } from "zod";
import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// lead_created — no T12 payload (entity created via §3.1)
export const leadCreatedPayloadSchema = z.object({}).merge(baseIngestionSchema);
export type LeadCreatedPayload = z.infer<typeof leadCreatedPayloadSchema>;

// lead_qualified — §3.2: qualificationCriteriaMet is free-text
export const leadQualifiedPayloadSchema = z
  .object({
    qualificationCriteriaMet: z
      .string({ error: "Les critères de qualification sont requis." })
      .max(2000),
  })
  .merge(baseIngestionSchema);
export type LeadQualifiedPayload = z.infer<typeof leadQualifiedPayloadSchema>;

// lead_disqualified — §3.2: disqualificationReason is free-text in Phase 2
export const leadDisqualifiedPayloadSchema = z
  .object({
    disqualificationReason: z.string({
      error: "La raison de disqualification est requise.",
    }),
    disqualificationNotes: z.string().max(2000).optional(),
  })
  .merge(baseIngestionSchema);
export type LeadDisqualifiedPayload = z.infer<typeof leadDisqualifiedPayloadSchema>;

// Submit schemas
export const submitLeadCreatedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
});
export const submitLeadQualifiedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: leadQualifiedPayloadSchema,
});
export const submitLeadDisqualifiedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: leadDisqualifiedPayloadSchema,
});
