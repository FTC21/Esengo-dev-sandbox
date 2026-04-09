import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// Tier 1 flattening: T12 fields remain at root level.
export const clientInteractionLoggedPayloadSchema = z
  .object({
    clientId: z.string().min(1, { message: "L'identifiant du client est requis." }),
    interactionType: z.enum(["call", "meeting", "visit", "whatsapp", "email", "sms"], {
      error: () => "Type d'interaction invalide.",
    }),
    interactionSubject: z.string().max(200, "Le sujet ne peut pas dépasser 200 caractères.").optional(),
    interactionNotes: z.string().max(2000, "Les notes ne peuvent pas dépasser 2000 caractères.").optional(),
    sentimentScore: z.number().int().min(1).max(5).optional(),
    followUpRequired: z.boolean().optional(),
    followUpDate: z.iso.date({ error: "La date de suivi est invalide." }).optional(),
  })
  .merge(baseIngestionSchema);
export type ClientInteractionLoggedPayload = z.infer<typeof clientInteractionLoggedPayloadSchema>;

export const submitClientInteractionSchema = eventInputSchema.extend(
  clientInteractionLoggedPayloadSchema.shape,
);
