// BIS Platform — Permission Handle Registry
// Source: MSDM T34 (25 canonical) + WB3 (3 provisional)
// Authority: GAP-01 Master Truth Table + GAP-02.3
//
// RULE: Every permission check in the codebase MUST use these enum
//       members. Raw permission handle string literals are
//       FORBIDDEN in all other files.
//       Typos become compiler errors: PermissionHandle.VIEW_OWN_RECODS -> TS2551

export const PermissionHandle = {
  // -- Visibility (4) --
  VIEW_OWN_RECORDS: "perm_view_own_records",
  VIEW_TEAM_RECORDS: "perm_view_team_records",
  VIEW_DEPARTMENT_RECORDS: "perm_view_department_records",
  VIEW_ENTERPRISE_RECORDS: "perm_view_enterprise_records",

  // -- Execution (3) --
  CREATE_OPERATIONAL_EVENTS: "perm_create_operational_events",
  UPDATE_EDITABLE_RECORDS: "perm_update_editable_records",
  SUBMIT_FORMS: "perm_submit_forms",

  // -- Workflow (1) --
  TRIGGER_WORKFLOW_TRANSITION: "perm_trigger_workflow_transition",

  // -- Approval (2) --
  APPROVE_WORKFLOW_ACTION: "perm_approve_workflow_action",
  REJECT_WORKFLOW_ACTION: "perm_reject_workflow_action",

  // -- Exception (2) --
  REOPEN_CLOSED_RECORDS: "perm_reopen_closed_records",
  MANAGE_QUARANTINE_ITEMS: "perm_manage_quarantine_items",

  // -- Override (1) --
  OVERRIDE_VALIDATION_RULE: "perm_override_validation_rule",

  // -- Correction (2) --
  CORRECT_ERRONEOUS_RECORDS: "perm_correct_erroneous_records",
  RESOLVE_SYNC_CONFLICTS: "perm_resolve_sync_conflicts",

  // -- Batch (1) --
  RUN_BULK_OPERATIONS: "perm_run_bulk_operations",

  // -- Integration (1) --
  USE_API_INTEGRATION: "perm_use_api_integration",

  // -- Audit (2) --
  VIEW_AUDIT_RECORDS: "perm_view_audit_records",
  VIEW_RESTRICTED_LOGS: "perm_view_restricted_logs",

  // -- Data Movement (1) --
  EXPORT_SENSITIVE_DATA: "perm_export_sensitive_data",

  // -- Administration (5) --
  MANAGE_PERMISSIONS: "perm_manage_permissions",
  MANAGE_REFERENCE_DATA: "perm_manage_reference_data",
  MANAGE_VALIDATION_RULES: "perm_manage_validation_rules",
  MANAGE_MONITORING_THRESHOLDS: "perm_manage_monitoring_thresholds",
  ACCESS_SECURITY_CONTROLS: "perm_access_security_controls",

  // -- WB3-Originated (3) - provisional, pending T34 amendment --
  MANAGE_USERS: "perm_manage_users",
  MANAGE_ORGANIZATION: "perm_manage_organization",
  MANAGE_ROLES: "perm_manage_roles",
  OVERRIDE_WORKFLOW_RULES: "perm_override_workflow_rules",
} as const;

export type PermissionHandleValue = (typeof PermissionHandle)[keyof typeof PermissionHandle];

// Alias kept for P21 compatibility while preserving existing imports.
export const PERMISSION = PermissionHandle;

/** Permission categories for SoD checks and governance guards.
 * `perm_view_restricted_logs` intentionally maps to `audit_restricted`
 * to support SoD Rule #4 separation from standard audit visibility. */
export const PERMISSION_CATEGORIES: Record<string, string> = {
  perm_view_own_records: "visibility",
  perm_view_team_records: "visibility",
  perm_view_department_records: "visibility",
  perm_view_enterprise_records: "visibility",
  perm_create_operational_events: "execution",
  perm_update_editable_records: "execution",
  perm_submit_forms: "execution",
  perm_trigger_workflow_transition: "workflow",
  perm_approve_workflow_action: "approval",
  perm_reject_workflow_action: "approval",
  perm_reopen_closed_records: "exception",
  perm_override_validation_rule: "override",
  perm_correct_erroneous_records: "correction",
  perm_resolve_sync_conflicts: "correction",
  perm_manage_quarantine_items: "exception",
  perm_run_bulk_operations: "batch",
  perm_use_api_integration: "integration",
  perm_view_audit_records: "audit",
  perm_view_restricted_logs: "audit_restricted",
  perm_export_sensitive_data: "data_movement",
  perm_manage_permissions: "administration",
  perm_manage_reference_data: "administration",
  perm_manage_validation_rules: "administration",
  perm_manage_monitoring_thresholds: "administration",
  perm_access_security_controls: "administration",
  // Existing provisional permissions (kept for backward compatibility).
  perm_manage_users: "administration",
  perm_manage_organization: "administration",
  perm_manage_roles: "administration",
  perm_override_workflow_rules: "override",
};
