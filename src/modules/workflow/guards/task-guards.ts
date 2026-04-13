// src/modules/workflow/guards/task-guards.ts
//
// §4.2.4 — Task Lifecycle Guards
// 3 guards for the wf_task_standard template.
// Guards are READ-ONLY, IDEMPOTENT, and return FRENCH reasons.

import type { GuardFunction } from "./types";

/**
 * Guard: require_actual_time
 * Transition: transition_complete_task (in_progress → completed)
 * T12 dependency: actualTimeMinutes from taskCompletedPayloadSchema
 */
export const requireActualTime: GuardFunction = async ({ event }) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  return {
    allowed:
      payload?.actualTimeMinutes != null &&
      typeof payload.actualTimeMinutes === "number" &&
      payload.actualTimeMinutes > 0,
    reason: "Le temps reel de travail est requis pour terminer la tache.",
  };
};

/**
 * Guard: require_reopen_reason
 * SHARED between §4.2 (Task) and §4.3 (Incident).
 * Transitions: transition_reopen_task, transition_reopen_from_resolved,
 *   transition_reopen_from_closed
 * T12 dependency: reopenReason (≥ 10 chars)
 */
export const requireReopenReason: GuardFunction = async ({ event }) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  return {
    allowed:
      !!payload?.reopenReason &&
      typeof payload.reopenReason === "string" &&
      payload.reopenReason.trim().length >= 10,
    reason: "La raison de reouverture est requise (minimum 10 caracteres).",
  };
};

/**
 * Guard: verify_blocker_resolution
 * Transition: transition_resume_from_block (blocked → in_progress)
 * Dual-path:
 *   Case 1: Block linked to incident → check incident is resolved/closed
 *   Case 2: No linked incident → require blockResolutionNote (≥ 10 chars)
 * Read-only: queries incident status but does NOT modify it (§4.1.4).
 */
export const verifyBlockerResolution: GuardFunction = async ({
  entity,
  event,
  ctx,
}) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  // Case 1: Block linked to an incident
  const blockedByIncidentId =
    (entity as Record<string, unknown>).blockedByIncidentId ??
    payload?.relatedIncidentId;

  if (blockedByIncidentId) {
    const incident = await ctx.prisma.incident.findFirst({
      where: {
        id: blockedByIncidentId as string,
        organizationId: ctx.organizationId,
      },
      select: { status: true },
    });

    if (
      incident &&
      !["resolved", "completed", "closed"].includes(incident.status)
    ) {
      return {
        allowed: false,
        reason: "L'incident lie n'est pas encore resolu.",
      };
    }
    return { allowed: true };
  }

  // Case 2: No linked incident — require resolution note
  if (
    !payload?.blockResolutionNote ||
    typeof payload.blockResolutionNote !== "string" ||
    payload.blockResolutionNote.trim().length < 10
  ) {
    return {
      allowed: false,
      reason:
        "Une description de resolution du blocage est requise (minimum 10 caracteres).",
    };
  }
  return { allowed: true };
};
