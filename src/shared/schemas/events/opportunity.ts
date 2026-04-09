import { z } from "zod";
import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// opportunity_evaluation_started — no T12 payload (base only per §3.2)
export const opportunityEvaluationStartedPayloadSchema = z
  .object({})
  .merge(baseIngestionSchema);
export type OpportunityEvaluationStartedPayload = z.infer<
  typeof opportunityEvaluationStartedPayloadSchema
>;

// opportunity_proposal_submitted — XOF integer values
export const opportunityProposalPayloadSchema = z
  .object({
    proposalValue: z
      .number()
      .positive({ message: "La valeur de proposition doit être positive." })
      .int({ message: "Le montant doit être un entier (XOF)." }),
    proposalCurrency: z.string().default("XOF"),
  })
  .merge(baseIngestionSchema);
export type OpportunityProposalPayload = z.infer<typeof opportunityProposalPayloadSchema>;

// opportunity_negotiation_started — no T12 payload (base only per §3.2)
export const opportunityNegotiationStartedPayloadSchema = z
  .object({})
  .merge(baseIngestionSchema);
export type OpportunityNegotiationStartedPayload = z.infer<
  typeof opportunityNegotiationStartedPayloadSchema
>;

// opportunity_closed_won — XOF integer values
export const opportunityClosedWonPayloadSchema = z
  .object({
    finalDealValue: z
      .number()
      .positive({ message: "La valeur finale doit être positive." })
      .int({ message: "Le montant doit être un entier (XOF)." }),
    dealCurrency: z.string().default("XOF"),
  })
  .merge(baseIngestionSchema);
export type OpportunityClosedWonPayload = z.infer<typeof opportunityClosedWonPayloadSchema>;

// opportunity_closed_lost — §3.2: lossReason is free-text in Phase 2
export const opportunityClosedLostPayloadSchema = z
  .object({
    lossReason: z.string({ error: "La raison de perte est requise." }),
    lossNotes: z.string().max(2000).optional(),
  })
  .merge(baseIngestionSchema);
export type OpportunityClosedLostPayload = z.infer<typeof opportunityClosedLostPayloadSchema>;

// Submit schemas
export const submitOpportunityEvaluationStartedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
});
export const submitOpportunityProposalSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: opportunityProposalPayloadSchema,
});
export const submitOpportunityNegotiationStartedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
});
export const submitOpportunityClosedWonSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: opportunityClosedWonPayloadSchema,
});
export const submitOpportunityClosedLostSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant est requis." }),
  payload: opportunityClosedLostPayloadSchema,
});
