// =============================================================================
// BIS Platform — Data Validation Types
// Authority: WB3 §7.2 (A++ LOCKED)
// Prompt: P17 of 24
// =============================================================================

export interface ValidationRule {
  /** Unique rule identifier (e.g., 'val_due_date_future') */
  handle: string;
  /** Entity/event types this rule applies to */
  appliesTo: string[];
  /** Validation layer classification */
  layer: "structural" | "business" | "database";
  /** Error blocks mutation, warning is advisory only */
  severity: "error" | "warning";
  /** Rule evaluation function */
  validate:
    | ((context: ValidationContext) => Promise<ValidationResult>)
    | ((context: ValidationContext) => ValidationResult);
}

export interface ValidationContext {
  /** Entity or event type (e.g., 'task', 'operational_event') */
  entityType: string;
  /** Mutation type */
  action: "create" | "update";
  /** The mutation payload */
  data: Record<string, unknown>;
  /** Current DB state (for updates) */
  existing?: Record<string, unknown> | null;
  /** Request context */
  ctx: {
    userId: string;
    organizationId: string;
  };
}

export interface ValidationResult {
  /** Whether validation passed */
  valid: boolean;
  /** Rule that produced this result */
  ruleHandle: string;
  /** Severity from rule definition */
  severity: "error" | "warning";
  /** French error message (non-nullable) */
  messageFr: string;
  /** Field that failed validation (for inline display) */
  affectedField?: string;
}
