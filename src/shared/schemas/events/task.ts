import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// task_created — no T12 payload
export const taskCreatedPayloadSchema = z.object({}).merge(baseIngestionSchema);
export type TaskCreatedPayload = z.infer<typeof taskCreatedPayloadSchema>;

// task_started — no T12 payload
export const taskStartedPayloadSchema = z.object({}).merge(baseIngestionSchema);
export type TaskStartedPayload = z.infer<typeof taskStartedPayloadSchema>;

// task_paused — §3.2: pauseReasonCategory is free-text in Phase 2
export const taskPausedPayloadSchema = z.object({
  pauseReasonCategory: z.string({ error: "La raison de pause est requise." }),
  pauseNotes: z.string().max(1000).optional(),
}).merge(baseIngestionSchema);
export type TaskPausedPayload = z.infer<typeof taskPausedPayloadSchema>;

// task_resumed
export const taskResumedPayloadSchema = z.object({
  resumedFromState: z.enum(["paused", "blocked"], {
    error: () => "L'état de reprise est invalide.",
  }),
}).merge(baseIngestionSchema);
export type TaskResumedPayload = z.infer<typeof taskResumedPayloadSchema>;

// task_blocked — §3.2: blockedReasonCategory is free-text in Phase 2
export const taskBlockedPayloadSchema = z.object({
  blockedReasonCategory: z.string({ error: "La raison de blocage est requise." }),
  relatedIncidentId: z.string().optional(),
  blockedNotes: z.string().max(1000).optional(),
}).merge(baseIngestionSchema);
export type TaskBlockedPayload = z.infer<typeof taskBlockedPayloadSchema>;

// task_updated — §3.2: changeType is free-text in Phase 2
export const taskUpdatedPayloadSchema = z.object({
  changeType: z.string({ error: "Le type de modification est requis." }),
  previousValue: z.string().optional(),
  newValue: z.string().optional(),
}).merge(baseIngestionSchema);
export type TaskUpdatedPayload = z.infer<typeof taskUpdatedPayloadSchema>;

// task_completed
export const taskCompletedPayloadSchema = z.object({
  actualTimeMinutes: z.number().int().positive("Le temps réel doit être positif.").optional(),
  qualityRatingScore: z.number().int().min(1).max(5).optional(),
  completionValidationStatus: z.enum(["validated", "pending_review", "rejected"]).optional(),
  completionNotes: z.string().max(2000).optional(),
}).merge(baseIngestionSchema);
export type TaskCompletedPayload = z.infer<typeof taskCompletedPayloadSchema>;

// task_reopened — §3.2: reopenReason is free-text
export const taskReopenedPayloadSchema = z.object({
  reopenReason: z.string().min(1, "Le motif de réouverture est requis.").max(1000),
  reworkCategory: z.string().optional(),
}).merge(baseIngestionSchema);
export type TaskReopenedPayload = z.infer<typeof taskReopenedPayloadSchema>;

export const submitTaskCreatedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant de tâche est requis." }),
});

export const submitTaskStartedSchema = submitTaskCreatedSchema;

export const submitTaskPausedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant de tâche est requis." }),
  payload: taskPausedPayloadSchema,
});

export const submitTaskResumedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant de tâche est requis." }),
  payload: taskResumedPayloadSchema,
});

export const submitTaskBlockedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant de tâche est requis." }),
  payload: taskBlockedPayloadSchema,
});

export const submitTaskUpdatedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant de tâche est requis." }),
  payload: taskUpdatedPayloadSchema,
});

export const submitTaskCompletedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant de tâche est requis." }),
  payload: taskCompletedPayloadSchema,
});

export const submitTaskReopenedSchema = eventInputSchema.extend({
  entityId: z.string({ error: "L'identifiant de tâche est requis." }),
  payload: taskReopenedPayloadSchema,
});
