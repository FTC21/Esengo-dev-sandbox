import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// Tier 1 flattening: T12 fields remain at root level.
export const assetUsageRecordedPayloadSchema = z
  .object({
    assetId: z.string().min(1, { message: "L'identifiant de l'actif est requis." }),
    quantityUsed: z.number().positive("La quantité utilisée doit être positive."),
    usageUnitId: z.string({ error: "L'unité d'usage est requise." }),
    relatedTaskId: z.string().optional(),
    wastePercentage: z.number().min(0).max(100).optional(),
  })
  .merge(baseIngestionSchema);
export type AssetUsageRecordedPayload = z.infer<typeof assetUsageRecordedPayloadSchema>;

export const submitAssetUsageSchema = eventInputSchema.extend(
  assetUsageRecordedPayloadSchema.shape,
);
