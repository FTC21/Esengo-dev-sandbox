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

export const GUARD_REGISTRY: Record<string, GuardFunction> = {
  // -- TASK GUARDS (§4.2) — will be populated in Prompt S2-B --

  // -- INCIDENT GUARDS (§4.3) — will be populated in Prompt S2-B --

  // -- COMMERCIAL GUARDS (§4.4) — will be populated in Prompt S2-C --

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
