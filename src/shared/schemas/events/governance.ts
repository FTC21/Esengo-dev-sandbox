import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";

// Meta-event without T12 payload fields.
export const workflowStateChangedPayloadSchema = z.object({}).merge(baseIngestionSchema);
export type WorkflowStateChangedPayload = z.infer<typeof workflowStateChangedPayloadSchema>;

export const validationFailedPayloadSchema = z
  .object({
    validationRuleId: z.uuid({ error: "L'identifiant de la règle de validation est requis." }),
    affectedFieldHandle: z.string().min(1, "Le champ affecté est requis."),
    validationMessage: z
      .string()
      .min(1, "Le message de validation est requis.")
      .max(500, "Le message de validation ne peut pas dépasser 500 caractères."),
    sourceFormHandle: z.string().optional(),
  })
  .merge(baseIngestionSchema);
export type ValidationFailedPayload = z.infer<typeof validationFailedPayloadSchema>;

export const validationPassedPayloadSchema = z
  .object({
    validationRuleId: z.uuid({ error: "L'identifiant de la règle de validation est requis." }),
    affectedFieldHandle: z.string().min(1, "Le champ affecté est requis."),
    validationResult: z.enum(["passed", "passed_with_warning"], {
      error: "Le résultat de validation est invalide.",
    }),
  })
  .merge(baseIngestionSchema);
export type ValidationPassedPayload = z.infer<typeof validationPassedPayloadSchema>;

export const dataCorrectedPayloadSchema = z
  .object({
    correctionId: z.uuid({ error: "L'identifiant de correction est requis." }),
    correctedRecordId: z.uuid({ error: "L'identifiant de l'enregistrement corrigé est requis." }),
    affectedFieldHandle: z.string().min(1, "Le champ affecté est requis."),
    correctingActorId: z.uuid({ error: "L'identifiant de l'acteur de correction est requis." }),
    correctionTimestamp: z.iso.datetime({ error: "La date de correction est invalide." }),
  })
  .merge(baseIngestionSchema);
export type DataCorrectedPayload = z.infer<typeof dataCorrectedPayloadSchema>;
