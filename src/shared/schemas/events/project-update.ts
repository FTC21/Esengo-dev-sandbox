import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// Tier 1 flattening: T12 fields remain at root level.
export const projectUpdateSubmittedPayloadSchema = z
  .object({
    projectId: z.uuid({ error: "L'identifiant du projet est requis." }),
    milestoneId: z.uuid().optional(),
    completionPercentage: z.number().min(0).max(100),
    progressStatusRag: z.enum(["red", "amber", "green"], {
      error: "Le statut d'avancement est invalide.",
    }),
    progressNotes: z.string().max(2000, "Les notes d'avancement ne peuvent pas dépasser 2000 caractères.").optional(),
  })
  .merge(baseIngestionSchema);
export type ProjectUpdateSubmittedPayload = z.infer<typeof projectUpdateSubmittedPayloadSchema>;

export const submitProjectUpdateSchema = eventInputSchema.extend(
  projectUpdateSubmittedPayloadSchema.shape,
);
