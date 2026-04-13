// src/modules/workflow/engine.ts
//
// Core workflow engine — template loading, transition lookup,
// guard orchestration, and transition execution.
// Authority: WB3 §4.1.3, §4.1.5

import { TRPCError } from "@trpc/server";
import { prisma } from "@/lib/prisma";
import { evaluateGuards } from "./guards";
import type {
  GuardContext,
  WorkflowState,
  WorkflowTransition,
} from "./guards/types";

/**
 * Load an active WorkflowTemplate by ID. Fail-closed if missing or inactive.
 * @param tx - Optional Prisma transaction client. Pass the `tx` from
 *   prisma.$transaction(async (tx) => { ... }) if inside a transaction.
 */
export async function loadActiveTemplate(
  templateId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tx?: any,
) {
  const db = tx ?? prisma;
  const template = await db.workflowTemplate.findUnique({
    where: { id: templateId },
  });

  if (!template || !template.isActive) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Configuration de workflow manquante ou desactivee.",
    });
  }

  return {
    ...template,
    states: template.statesJson as unknown as WorkflowState[],
    transitions: template.transitionsJson as unknown as WorkflowTransition[],
  };
}

/**
 * Find a matching transition for the given event + current state.
 * Returns null if no valid transition exists (fail-closed upstream).
 */
export function findTransition(
  transitions: WorkflowTransition[],
  triggerEvent: string,
  currentState: string | null,
): WorkflowTransition | null {
  return (
    transitions.find(
      (transition) =>
        transition.triggerEvent === triggerEvent &&
        (transition.fromState === currentState ||
          (transition.fromState === null && currentState === null)),
    ) ?? null
  );
}

/**
 * Full transition validation: permission check + guard evaluation.
 * Called from the ingestion pipeline (§2.3 Stage 4).
 */
export async function validateTransition(
  transition: WorkflowTransition,
  guardContext: GuardContext,
): Promise<void> {
  for (const permission of transition.permissionRequirements) {
    if (!guardContext.ctx.permissions.includes(permission)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Permission insuffisante pour cette transition.",
      });
    }
  }

  const guardResult = await evaluateGuards(
    transition.guardConditions,
    guardContext,
  );
  if (!guardResult.allowed) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: guardResult.reason ?? "Transition refusee par une regle metier.",
    });
  }
}

/**
 * Returns transitions that are structurally valid (correct fromState)
 * AND permission-authorized for the current user.
 * Guards that depend on event payload are NOT evaluated here —
 * they are listed for the UI to pre-inform the user.
 */
export function getAvailableTransitions(
  transitions: WorkflowTransition[],
  currentState: string,
  userPermissions: string[],
): Array<{
  handle: string;
  toState: string;
  triggerEvent: string;
  labelFr?: string;
  guardConditions: string[];
}> {
  return transitions
    .filter(
      (transition) =>
        transition.fromState === currentState &&
        transition.permissionRequirements.every((permission) =>
          userPermissions.includes(permission),
        ),
    )
    .map((transition) => ({
      handle: transition.handle,
      toState: transition.toState,
      triggerEvent: transition.triggerEvent,
      labelFr: transition.labelFr,
      guardConditions: transition.guardConditions,
    }));
}
