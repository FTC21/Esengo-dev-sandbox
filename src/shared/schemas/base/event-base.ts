import { z } from "zod";
import {
  entityTypeEnum,
  eventHandleEnum,
  eventInputSchema,
  recordStatusEnum,
  sourceAppEnum,
  sourceModuleHandleEnum,
  type EventInput,
} from "@/shared/schemas/base/event-input";

export {
  entityTypeEnum,
  eventHandleEnum,
  eventInputSchema,
  recordStatusEnum,
  sourceAppEnum,
  sourceModuleHandleEnum,
  type EventInput,
};

// ═══ STAGE 3: PERSISTENCE-READY (used internally by ingestion pipeline) ═══
export const eventPersistenceSchema = eventInputSchema.extend({
  id: z.string().uuid(),
  organizationId: z.string(),
  userId: z.string(),
  createdByUserId: z.string().optional(),
  eventDate: z.date(),
  recordStatus: recordStatusEnum,
  sourceApp: sourceAppEnum,
  createdAt: z.date(),
});

export type EventPersistence = z.infer<typeof eventPersistenceSchema>;
