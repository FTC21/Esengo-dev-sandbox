// src/modules/workflow/integrate.ts
//
// Integration hook for the §2.3 ingestion pipeline.
// Called at Stage 4 (guard evaluation) when an entity has a
// linked WorkflowTemplate.
// Authority: WB3 §4.1.5

import { TRPCError } from "@trpc/server";
import {
  findTransition,
  loadActiveTemplate,
  validateTransition,
} from "./engine";
import type {
  GuardContext,
  WorkflowGuardTRPCContext,
  WorkflowTransition,
} from "./guards/types";

export type WorkflowValidationResult = {
  /** The matched transition — used to determine the new status */
  transition: WorkflowTransition;
  /** The new state the entity should move to */
  newStatus: string;
};

/**
 * Validate a lifecycle event against the entity's WorkflowTemplate.
 * Returns the matched transition and new status if all checks pass.
 * Throws TRPCError if the transition is invalid or a guard fails.
 *
 * IMPORTANT: This function is READ-ONLY. It does NOT update entity
 * status or persist events. The caller (ingestEvent) handles persistence.
 */
export async function validateWorkflowTransition(
  workflowTemplateId: string,
  eventHandle: string,
  currentStatus: string,
  entity: Record<string, unknown>,
  event: Record<string, unknown>,
  ctx: WorkflowGuardTRPCContext,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tx?: any,
): Promise<WorkflowValidationResult> {
  const template = await loadActiveTemplate(workflowTemplateId, tx);

  const transition = findTransition(
    template.transitions,
    eventHandle,
    currentStatus,
  );
  if (!transition) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Transition non autorisee depuis l'etat actuel.",
    });
  }

  const guardContext: GuardContext = { entity, event, ctx };
  await validateTransition(transition, guardContext);

  return {
    transition,
    newStatus: transition.toState,
  };
}
