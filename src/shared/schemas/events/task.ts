import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

// WB3 §3.2: no T12 payload for task_created (base only in Phase 2)
export const taskCreatedPayloadSchema = z.object({}).merge(baseIngestionSchema);
export type TaskCreatedPayload = z.infer<typeof taskCreatedPayloadSchema>;

// WB3 §3.2: no T12 payload for task_started (base only in Phase 2)
export const taskStartedPayloadSchema = z.object({}).merge(baseIngestionSchema);
export type TaskStartedPayload = z.infer<typeof taskStartedPayloadSchema>;

export const taskPausedPayloadSchema = z
  .object({
    taskId: z.uuid({ error: "L'identifiant de la tâche est requis." }),
    pauseTimestamp: z.iso.datetime({ error: "La date de pause est invalide." }),
    pauseReason: z.string().max(500, "Le motif de pause ne peut pas dépasser 500 caractères.").optional(),
    pauseReasonCategory: z.enum(["break", "awaiting_input", "priority_shift"], {
      error: "La catégorie de pause est invalide.",
    }),
  })
  .merge(baseIngestionSchema);
export type TaskPausedPayload = z.infer<typeof taskPausedPayloadSchema>;

export const taskResumedPayloadSchema = z
  .object({
    taskId: z.uuid({ error: "L'identifiant de la tâche est requis." }),
    resumeTimestamp: z.iso.datetime({ error: "La date de reprise est invalide." }),
    resumedFromState: z.enum(["paused", "blocked"], {
      error: "L'état de reprise est invalide.",
    }),
  })
  .merge(baseIngestionSchema);
export type TaskResumedPayload = z.infer<typeof taskResumedPayloadSchema>;

export const taskBlockedPayloadSchema = z
  .object({
    taskId: z.uuid({ error: "L'identifiant de la tâche est requis." }),
    blockTimestamp: z.iso.datetime({ error: "La date de blocage est invalide." }),
    blockedReason: z.string().max(500, "Le motif de blocage ne peut pas dépasser 500 caractères.").optional(),
    blockedReasonCategory: z.enum(
      ["dependency", "resource_gap", "client_delay", "approval_pending", "external_constraint"],
      {
        error: "La catégorie de blocage est invalide.",
      },
    ),
    blockingEntityType: z.enum(["user", "dept", "client", "system"]).optional(),
    blockingEntityId: z.uuid().optional(),
    relatedIncidentId: z.uuid().optional(),
    impactScore: z.number().int().min(1).max(5).optional(),
  })
  .merge(baseIngestionSchema);
export type TaskBlockedPayload = z.infer<typeof taskBlockedPayloadSchema>;

export const taskUpdatedPayloadSchema = z
  .object({
    taskId: z.uuid({ error: "L'identifiant de la tâche est requis." }),
    changeType: z.enum(["assignment", "priority", "deadline", "description"], {
      error: "Le type de modification est invalide.",
    }),
    previousValue: z.string().optional(),
    newValue: z.string().optional(),
  })
  .merge(baseIngestionSchema);
export type TaskUpdatedPayload = z.infer<typeof taskUpdatedPayloadSchema>;

export const taskCompletedPayloadSchema = z
  .object({
    taskId: z.uuid({ error: "L'identifiant de la tâche est requis." }),
    completionTimestamp: z.iso.datetime({ error: "La date de complétion est invalide." }),
    actualTimeMinutes: z.number().int().positive("Le temps réel doit être positif."),
    completionValidationStatus: z.enum(["pending", "validated", "rejected"], {
      error: "Le statut de validation est invalide.",
    }),
    qualityRatingScore: z.number().int().min(1).max(5).optional(),
    completionNotes: z.string().max(2000, "Les notes ne peuvent pas dépasser 2000 caractères.").optional(),
  })
  .merge(baseIngestionSchema);
export type TaskCompletedPayload = z.infer<typeof taskCompletedPayloadSchema>;

export const taskReopenedPayloadSchema = z
  .object({
    taskId: z.uuid({ error: "L'identifiant de la tâche est requis." }),
    reopenTimestamp: z.iso.datetime({ error: "La date de réouverture est invalide." }),
    reopenReason: z
      .string()
      .min(1, "Le motif de réouverture est requis.")
      .max(1000, "Le motif de réouverture ne peut pas dépasser 1000 caractères."),
    reworkCategory: z.enum(["quality_issue", "incomplete_work", "scope_change", "client_feedback"]).optional(),
  })
  .merge(baseIngestionSchema);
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
