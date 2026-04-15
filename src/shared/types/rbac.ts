// =============================================================================
// BIS Platform — RBAC & SoD Types
// Authority: WB3 §7.6 (A++ LOCKED)
// Prompt: P21 of 24
// =============================================================================

export type SoDTier = "A" | "B";

export interface SoDRule {
  id: number;
  tier: SoDTier;
  forbiddenPair: [string, string];
  descriptionFr: string;
}

export interface SoDViolation {
  ruleId: number;
  descriptionFr: string;
  conflictingCategories: [string, string];
}

export interface PermissionCacheEntry {
  userId: string;
  organizationId: string;
  sessionTokenHash: string;
  permissions: string[];
  resolvedAt: Date;
  expiresAt: Date;
}
