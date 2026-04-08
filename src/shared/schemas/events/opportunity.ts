import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";

export const opportunityEvaluationStartedPayloadSchema = z
  .object({
    opportunityId: z.uuid({ error: "L'identifiant de l'opportunité est requis." }),
    evaluationStartTimestamp: z.iso.datetime({ error: "La date de début d'évaluation est invalide." }),
    assignedAccountManagerId: z.uuid({ error: "L'identifiant du responsable est requis." }),
  })
  .merge(baseIngestionSchema);
export type OpportunityEvaluationStartedPayload = z.infer<typeof opportunityEvaluationStartedPayloadSchema>;

export const opportunityProposalSubmittedPayloadSchema = z
  .object({
    opportunityId: z.uuid({ error: "L'identifiant de l'opportunité est requis." }),
    proposalTimestamp: z.iso.datetime({ error: "La date de soumission de la proposition est invalide." }),
    proposalValue: z.number().positive("La valeur de proposition doit être positive."),
    proposalCurrencyId: z.string().optional(),
  })
  .merge(baseIngestionSchema);
export type OpportunityProposalSubmittedPayload = z.infer<typeof opportunityProposalSubmittedPayloadSchema>;

export const opportunityNegotiationStartedPayloadSchema = z
  .object({
    opportunityId: z.uuid({ error: "L'identifiant de l'opportunité est requis." }),
    negotiationStartTimestamp: z.iso.datetime({ error: "La date de début de négociation est invalide." }),
  })
  .merge(baseIngestionSchema);
export type OpportunityNegotiationStartedPayload = z.infer<typeof opportunityNegotiationStartedPayloadSchema>;

export const opportunityClosedWonPayloadSchema = z
  .object({
    opportunityId: z.uuid({ error: "L'identifiant de l'opportunité est requis." }),
    closeTimestamp: z.iso.datetime({ error: "La date de clôture est invalide." }),
    finalDealValue: z.number().positive("La valeur finale doit être positive."),
    dealCurrencyId: z.string().optional(),
  })
  .merge(baseIngestionSchema);
export type OpportunityClosedWonPayload = z.infer<typeof opportunityClosedWonPayloadSchema>;

export const opportunityClosedLostPayloadSchema = z
  .object({
    opportunityId: z.uuid({ error: "L'identifiant de l'opportunité est requis." }),
    lossTimestamp: z.iso.datetime({ error: "La date de perte est invalide." }),
    lossReasonCategory: z.enum(["price", "competitor", "timing", "scope"], {
      error: "La catégorie de perte est invalide.",
    }),
  })
  .merge(baseIngestionSchema);
export type OpportunityClosedLostPayload = z.infer<typeof opportunityClosedLostPayloadSchema>;
