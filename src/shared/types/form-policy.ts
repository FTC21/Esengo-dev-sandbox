// =============================================================================
// BIS Platform - Form Policy Manifest Types (UXA §10.10)
// Authority: UXA v3.1 (A++ LOCKED)
// Prompt: UX-05 of 21
// =============================================================================

import type { FieldTrustState } from "./trust";

/** §10.6 Control types - determines which UI component renders */
export type ControlType =
  | "text"
  | "textarea"
  | "select"
  | "search-select"
  | "search-select-create"
  | "date"
  | "datetime"
  | "number"
  | "toggle"
  | "phone"
  | "currency";

/** §10.5 Validation profile - references P17 validator registry */
export type ValidationProfile =
  | "required_string_min1"
  | "required_string_3_200"
  | "optional_string_max2000"
  | "required_phone_local"
  | "optional_email"
  | "required_date_future"
  | "required_select_one"
  | "optional_number_positive"
  | "required_xof_amount"
  | "required_fk"
  | "optional_fk"
  | "none";

/** R7 blocking mode - determines whether field blocks submission */
export type BlockingMode = "blocking" | "forgiving";

/** Visibility rule - determines when field is shown */
export type VisibilityRule = "always" | "progressive" | "role_based" | "hidden";

/** Stage-specific overrides for a field (R7 compliance).
 *  Only the overridden properties are specified. Base values
 *  apply for any property not overridden. */
export interface FieldStageOverride {
  blockingMode?: BlockingMode;
  validationProfile?: ValidationProfile;
  visibilityRule?: VisibilityRule;
  trustState?: FieldTrustState;
}

/** Base field policy - the default behavior before stage overrides.
 *
 *  STRUCTURE NOTE: §10.10 uses a nested structure with
 *  { baseProfile: FieldMetadataToken, stageOverrides: {...} }.
 *  This implementation FLATTENS the base profile into FieldPolicy
 *  directly, with stageOverrides as a sibling property.
 *  Functionally equivalent, less nesting, same semantics.
 *  Resolver handles the merge correctly regardless. */
export interface FieldPolicy {
  /** Field handle (matches Prisma field name) */
  handle: string;
  /** French display label */
  label: string;
  /** French placeholder */
  placeholder: string;
  /** French help text */
  helpText: string;
  /** UI control type (§10.6) */
  controlType: ControlType;
  /** Validation profile name (§10.5, references P17) */
  validationProfile: ValidationProfile;
  /** Default value strategy */
  defaultStrategy: string;
  /** R7 blocking/forgiving mode */
  blockingMode: BlockingMode;
  /** Visibility rule */
  visibilityRule: VisibilityRule;
  /** Trust state (§8.2) */
  trustState: FieldTrustState;
  /** Stage-specific overrides.
   *  Keys are workflow stage handles (e.g., "state_lead_captured").
   *  ⚠️ ADAPT: Use actual stage handles from Step 0 discovery. */
  stageOverrides?: Record<string, FieldStageOverride>;
}

/** §10.10 Form Policy Manifest - the single source of truth
 *  for field behavior on a given surface. */
export interface FormPolicyManifest {
  /** Semantic version (e.g., "1.0.0") */
  manifestVersion: string;
  /** SHA-256 hash of serialized field policies (audit verification) */
  manifestHash: string;
  /** Surface identifier (e.g., "form_lead_capture") */
  surfaceId: string;
  /** Associated workflow type (e.g., "lead_qualification") */
  workflowType: string;
  /** ISO 8601 generation timestamp */
  generatedAt: string;
  /** Field policies keyed by field handle */
  fields: Record<string, FieldPolicy>;
}

/** Resolved field policy after stage overrides are applied.
 *  This is what components consume at render time. */
export interface ResolvedFieldPolicy {
  handle: string;
  label: string;
  placeholder: string;
  helpText: string;
  controlType: ControlType;
  validationProfile: ValidationProfile;
  defaultStrategy: string;
  blockingMode: BlockingMode;
  visibilityRule: VisibilityRule;
  trustState: FieldTrustState;
  /** Whether the field is rendered at all.
   *  true for 'always', 'progressive', 'role_based'.
   *  false only for 'hidden'.
   *  NOTE: Components use visibilityRule (above) for HOW to render:
   *  - 'always' -> render immediately
   *  - 'progressive' -> render behind "Plus de details" toggle
   *  - 'role_based' -> render if user has required role (deferred to surface prompts)
   *  - 'hidden' -> don't render */
  isVisible: boolean;
  /** Whether the field blocks form submission */
  isBlocking: boolean;
}
