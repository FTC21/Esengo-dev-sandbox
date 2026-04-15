// =============================================================================
// BIS Platform - Plan Ladder
// Authority: WB3 §8.3.2 (A++ LOCKED)
// =============================================================================

export const PLAN_LEVELS = {
  starter: 1,
  professional: 2,
  enterprise: 3,
} as const;

export type PlanTier = keyof typeof PLAN_LEVELS;

export function getPlanLevel(tier: string): number {
  return PLAN_LEVELS[tier as PlanTier] ?? PLAN_LEVELS.starter;
}

export const PLAN_METADATA = {
  starter: {
    label: "Plan 1 : Operationnel",
    portals: ["agent", "manager"],
    roles: ["worker", "supervisor", "manager"],
  },
  professional: {
    label: "Plan 2 : Management+",
    portals: ["agent", "manager", "executive"],
    roles: ["worker", "supervisor", "manager", "department_head", "executive"],
  },
  enterprise: {
    label: "Plan 3 : Strategique",
    portals: ["agent", "manager", "executive", "ceo"],
    roles: ["worker", "supervisor", "manager", "department_head", "executive", "ceo"],
  },
} as const;
