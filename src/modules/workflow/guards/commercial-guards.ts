// src/modules/workflow/guards/commercial-guards.ts
//
// WB3 4.4.7 - Commercial Pipeline Guards
// 7 guards for Lead qualification + Opportunity pipeline.
// All guards are READ-ONLY, IDEMPOTENT, FRENCH reasons.
//
// KEY DIFFERENCE: Commercial transitions are WORKER-EXECUTABLE.
// No permission gates on any transition. Guards enforce business
// logic only (data completeness, value validation, exclusivity).

import type { GuardFunction } from "./types";

// --- LEAD GUARDS (3) ------------------------------------------------

/**
 * Guard: require_lead_linkage
 * Transition: transition_start_review (captured -> under_review)
 * WB3 4.4.7 Guard 1: Validates that the client interaction event
 * is linked to THIS specific lead via relatedLeadId.
 * Strict identity match, not just existence.
 */
export const requireLeadLinkage: GuardFunction = async ({ entity, event }) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  const leadId = payload?.relatedLeadId;
  if (!leadId) {
    return {
      allowed: false,
      reason:
        "L'interaction doit etre liee a un prospect (relatedLeadId requis).",
    };
  }
  const entityId = (entity as Record<string, unknown>).id;
  if (leadId !== entityId) {
    return {
      allowed: false,
      reason: "L'interaction reference un prospect different.",
    };
  }
  return { allowed: true };
};

/**
 * Guard: require_qualification_criteria
 * Transition: transition_qualify_lead (under_review -> qualified)
 * WB3 4.4.7 Guard 2: qualificationCriteriaMet must be truthy.
 */
export const requireQualificationCriteria: GuardFunction = async ({ event }) => ({
  allowed: !!(event.payload as Record<string, unknown> | undefined)
    ?.qualificationCriteriaMet,
  reason:
    "Les criteres de qualification doivent etre remplis pour qualifier ce prospect.",
});

/**
 * Guard: require_disqualification_reason
 * Transition: transition_disqualify_lead (under_review -> disqualified)
 * WB3 4.4.7 Guard 3: disqualificationReason >= 10 chars.
 */
export const requireDisqualificationReason: GuardFunction = async ({ event }) => ({
  allowed: (() => {
    const payload = event.payload as Record<string, unknown> | undefined;
    return (
      !!payload?.disqualificationReason &&
      typeof payload.disqualificationReason === "string" &&
      payload.disqualificationReason.trim().length >= 10
    );
  })(),
  reason:
    "La raison de disqualification est requise (minimum 10 caracteres).",
});

// --- OPPORTUNITY GUARDS (4) -----------------------------------------

/**
 * Guard: require_exclusive_qualified_lead
 * Transition: transition_start_evaluation (null -> evaluation)
 * WB3 4.4.6: The 1:1 exclusive handoff guard.
 *   1. leadId must be present in payload
 *   2. Lead must be in "qualified" status
 *   3. No existing opportunity for this lead (exclusivity)
 * Read-only: queries Lead + Opportunity tables but modifies nothing.
 */
export const requireExclusiveQualifiedLead: GuardFunction = async ({
  event,
  ctx,
}) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  const leadId = payload?.leadId;
  if (!leadId || typeof leadId !== "string") {
    return {
      allowed: false,
      reason: "L'identifiant du prospect source est requis.",
    };
  }

  const lead = await ctx.prisma.lead.findFirst({
    where: {
      id: leadId,
      organizationId: ctx.organizationId,
    },
    select: { status: true },
  });

  if (!lead) {
    return {
      allowed: false,
      reason: "Prospect introuvable.",
    };
  }

  if (lead.status !== "qualified") {
    return {
      allowed: false,
      reason: "Le prospect doit etre qualifie.",
    };
  }

  const existingCount = await ctx.prisma.opportunity.count({
    where: {
      leadId,
      organizationId: ctx.organizationId,
    },
  });

  if (existingCount > 0) {
    return {
      allowed: false,
      reason: "Ce prospect possede deja une opportunite liee.",
    };
  }

  return { allowed: true };
};

/**
 * Guard: require_estimated_deal_value
 * Transition: transition_submit_proposal (evaluation -> proposal)
 * WB3 4.4.7 Guard 5: estimatedDealValue must be a positive XOF integer.
 */
export const requireEstimatedDealValue: GuardFunction = async ({ event }) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  const value = payload?.estimatedDealValue;
  if (value == null || typeof value !== "number") {
    return {
      allowed: false,
      reason: "La valeur estimee du contrat est requise.",
    };
  }
  if (!Number.isInteger(value) || value <= 0) {
    return {
      allowed: false,
      reason:
        "La valeur estimee doit etre un nombre entier positif (XOF, pas de decimales).",
    };
  }
  return { allowed: true };
};

/**
 * Guard: require_final_deal_value
 * Transition: transition_close_won (negotiation -> closed_won)
 * WB3 4.4.7 Guard 6: finalDealValue must be a positive XOF integer.
 */
export const requireFinalDealValue: GuardFunction = async ({ event }) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  const value = payload?.finalDealValue;
  if (value == null || typeof value !== "number") {
    return {
      allowed: false,
      reason: "La valeur finale du contrat est requise pour cloturer.",
    };
  }
  if (!Number.isInteger(value) || value <= 0) {
    return {
      allowed: false,
      reason:
        "La valeur finale doit etre un nombre entier positif (XOF, pas de decimales).",
    };
  }
  return { allowed: true };
};

/**
 * Guard: require_structured_loss
 * Transitions: transition_close_lost_from_eval, _from_proposal, _from_negotiation
 * WB3 4.4.7 Guard 7: Requires BOTH lossReasonCategory (enum) AND
 * lossReasonDescription (>= 10 chars).
 */
export const requireStructuredLoss: GuardFunction = async ({ event }) => {
  const payload = event.payload as Record<string, unknown> | undefined;
  const validLossCategories = [
    "price",
    "competitor",
    "timing",
    "unresponsive",
    "scope_mismatch",
    "budget_cut",
    "other",
  ] as const;

  const category = payload?.lossReasonCategory;
  if (
    !category ||
    typeof category !== "string" ||
    !validLossCategories.includes(
      category as (typeof validLossCategories)[number],
    )
  ) {
    return {
      allowed: false,
      reason:
        "La categorie de perte est requise (price, competitor, timing, unresponsive, scope_mismatch, budget_cut, other).",
    };
  }

  const description = payload?.lossReasonDescription;
  if (
    !description ||
    typeof description !== "string" ||
    description.trim().length < 10
  ) {
    return {
      allowed: false,
      reason: "La description de perte est requise (minimum 10 caracteres).",
    };
  }

  return { allowed: true };
};
