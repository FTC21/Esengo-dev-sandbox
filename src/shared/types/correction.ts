// =============================================================================
// BIS Platform — Error Detection & Correction Types
// Authority: WB3 §7.4 (A++ LOCKED)
// =============================================================================

export type CorrectionStatus = "flagged" | "approved" | "verified" | "rejected";

// NOTE: "under_review" is defined in §7.4.2 but deferred to Phase 4.
export type DetectionSource = "monitor" | "validation" | "user_report" | "audit";

export interface FieldCorrection {
  fieldName: string;
  previousValue: unknown;
  correctedValue: unknown;
  reasonFr: string;
}

export interface ErrorRule {
  handle: string;
  domain: string;
  labelFr: string;
  systemTriggered: boolean;
}
