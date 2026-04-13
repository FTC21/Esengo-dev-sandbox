// src/modules/workflow/guards/registry.ts
//
// Central registry of all guard functions.
// Authority: WB3 §4.1.4, §4.2.4, §4.3.4, §4.4.5
//
// RULES:
// - Guards are READ-ONLY: no DB writes, no event emissions
// - Guards are IDEMPOTENT: same input = same output
// - Denial reasons are in FRENCH
// - Guards are registered by handle — unknown handles cause fail-closed error

import { PermissionHandle } from "@/shared/constants/permissions";
import type { GuardFunction } from "./types";
import {
  requireActualTime,
  requireReopenReason,
  verifyBlockerResolution,
} from "./task-guards";
import {
  requireClosureValidation,
  requireResolutionSummary,
  verifyIncidentBlockerResolution,
} from "./incident-guards";
import {
  requireDisqualificationReason,
  requireEstimatedDealValue,
  requireExclusiveQualifiedLead,
  requireFinalDealValue,
  requireLeadLinkage,
  requireQualificationCriteria,
  requireStructuredLoss,
} from "./commercial-guards";

export const GUARD_REGISTRY: Record<string, GuardFunction> = {
  // -- TASK GUARDS (§4.2) --
  require_actual_time: requireActualTime,
  require_reopen_reason: requireReopenReason,
  verify_blocker_resolution: verifyBlockerResolution,

  // -- INCIDENT GUARDS (§4.3) --
  require_resolution_summary: requireResolutionSummary,
  require_closure_validation: requireClosureValidation,
  verify_incident_blocker_resolution: verifyIncidentBlockerResolution,

  // -- COMMERCIAL GUARDS (§4.4) --
  require_lead_linkage: requireLeadLinkage,
  require_qualification_criteria: requireQualificationCriteria,
  require_disqualification_reason: requireDisqualificationReason,
  require_exclusive_qualified_lead: requireExclusiveQualifiedLead,
  require_estimated_deal_value: requireEstimatedDealValue,
  require_final_deal_value: requireFinalDealValue,
  require_structured_loss: requireStructuredLoss,

  // NOTE: When entity-specific guards are added in S2-B/S2-C, consider
  // creating a GuardHandle enum (similar to PermissionHandle) in
  // @/shared/constants/workflow.ts to prevent handle string drift
  // between the GUARD_REGISTRY keys and WorkflowTemplate JSON values.

  // -- SHARED / PERMISSION-BASED GUARDS --

  /** Requires perm_approve_workflow_action for approval-gated transitions */
  require_approval_permission: async ({ ctx }) => ({
    allowed: ctx.permissions.includes(PermissionHandle.APPROVE_WORKFLOW_ACTION),
    reason: "L'approbation du responsable est requise pour cette action.",
  }),

  /** Requires perm_reopen_closed_records for reopening transitions */
  require_reopen_permission: async ({ ctx }) => ({
    allowed: ctx.permissions.includes(PermissionHandle.REOPEN_CLOSED_RECORDS),
    reason: "Seul un responsable peut reouvrir un element cloture.",
  }),
};
