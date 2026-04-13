// src/modules/workflow/guards/types.ts
//
// Guard function type system for the BIS Workflow Engine.
// Authority: WB3 §4.1.4

import type { TRPCContext } from "@/server/trpc/init";

export type WorkflowGuardTRPCContext = TRPCContext & {
  permissions: string[];
};

/** Current entity state passed to guard functions */
export type GuardContext = {
  /** Current entity record (Task, Incident, Lead, or Opportunity) */
  entity: Record<string, unknown>;
  /** Incoming event payload from the form submission */
  event: Record<string, unknown>;
  /** tRPC context with userId, organizationId, permissions */
  ctx: WorkflowGuardTRPCContext;
};

/** Result of a guard evaluation */
export type GuardResult = {
  /** Whether the transition is allowed */
  allowed: boolean;
  /** French error message if denied — shown to the user */
  reason?: string;
};

/** A guard function — async, read-only, idempotent */
export type GuardFunction = (context: GuardContext) => Promise<GuardResult>;

/** Shape of a single state in WorkflowTemplate.statesJson */
export type WorkflowState = {
  handle: string;
  labelFr: string;
  stateType:
    | "initial"
    | "active"
    | "paused"
    | "blocked"
    | "resolved"
    | "final"
    | "reopened";
  isFinal: boolean;
};

/** Shape of a single transition in WorkflowTemplate.transitionsJson */
export type WorkflowTransition = {
  handle: string;
  fromState: string | null;
  toState: string;
  triggerEvent: string;
  executionModality:
    | "manual_transition"
    | "system_triggered"
    | "conditional_auto";
  guardConditions: string[];
  permissionRequirements: string[];
  labelFr?: string;
};
