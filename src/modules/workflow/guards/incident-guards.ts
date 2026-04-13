// src/modules/workflow/guards/incident-guards.ts
//
// §4.3.4 — Incident Lifecycle Guards
// 3 guards for the wf_incident_standard template.
// require_reopen_reason is shared — registered via task-guards.ts.

import type { GuardFunction } from "./types";

/**
 * Guard: require_resolution_summary
 * Transition: transition_resolve_incident (in_progress → completed)
 * T12 dependency: resolutionDescription (≥ 20 chars)
 */
export const requireResolutionSummary: GuardFunction = async ({ event }) => ({
  ...(function () {
    const payload = event.payload as Record<string, unknown> | undefined;
    return {
  allowed:
      !!payload?.resolutionDescription &&
      typeof payload.resolutionDescription === "string" &&
      payload.resolutionDescription.trim().length >= 20,
  reason:
    "Une description de resolution detaillee est requise (minimum 20 caracteres).",
    };
  })(),
});

/**
 * Guard: require_closure_validation
 * Transition: transition_close_incident (completed → closed)
 * Two checks:
 *   1. closureValidationStatus must be "validated"
 *   2. Orphan-block defense: no tasks still blocked by this incident
 * Permission (perm_approve_workflow_action) handled by transition config.
 */
export const requireClosureValidation: GuardFunction = async ({
  event,
  entity,
  ctx,
}) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  if (payload?.closureValidationStatus !== "validated") {
    return {
      allowed: false,
      reason:
        "Le statut de validation doit etre 'valide' pour cloturer l'incident.",
    };
  }

  const entityId = (entity as Record<string, unknown>).id as string;
  const blockedEvents = await ctx.prisma.operationalEvent.findMany({
    where: {
      organizationId: ctx.organizationId,
      eventHandle: "task_blocked",
      recordStatus: "active",
      payload: {
        path: ["relatedIncidentId"],
        equals: entityId,
      },
    },
    select: { entityId: true },
  });

  const blockedEntityIds = [
    ...new Set(blockedEvents.map((blockedEvent) => blockedEvent.entityId).filter(Boolean)),
  ] as string[];

  if (blockedEntityIds.length > 0) {
    const stillBlockedCount = await ctx.prisma.task.count({
      where: {
        id: { in: blockedEntityIds },
        organizationId: ctx.organizationId,
        status: "blocked",
      },
    });

    if (stillBlockedCount > 0) {
      return {
        allowed: false,
        reason: `Impossible de cloturer : ${stillBlockedCount} tache(s) encore bloquee(s) par cet incident.`,
      };
    }
  }

  return { allowed: true };
};

/**
 * Guard: verify_incident_blocker_resolution
 * Transition: transition_resume_incident (blocked → in_progress)
 * Note-based only (not entity-linked — unlike task guard §4.2.4).
 * Incident blocks are internal process dependencies.
 */
export const verifyIncidentBlockerResolution: GuardFunction = async ({
  event,
}) => {
  const payload = event.payload as Record<string, unknown> | undefined;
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
