import type { ErrorRule } from "@/shared/types/correction";

/** 17 T33 error rules (§7.4.3). */
export const ERROR_RULES: ErrorRule[] = [
  { handle: "err_orphan_reference", domain: "all", labelFr: "Reference orpheline", systemTriggered: false },
  { handle: "err_stale_assignment", domain: "task,incident", labelFr: "Assignation perimee", systemTriggered: false },
  { handle: "err_invalid_state", domain: "workflow", labelFr: "Etat invalide", systemTriggered: false },
  { handle: "err_duplicate_record", domain: "all", labelFr: "Enregistrement duplique", systemTriggered: false },
  { handle: "err_missing_required_field", domain: "all", labelFr: "Champ requis manquant", systemTriggered: false },
  { handle: "err_inconsistent_dates", domain: "task,incident", labelFr: "Dates incoherentes", systemTriggered: false },
  { handle: "err_orphan_event", domain: "event", labelFr: "Evenement orphelin", systemTriggered: false },
  { handle: "err_duplicate_event", domain: "event", labelFr: "Evenement duplique", systemTriggered: false },
  { handle: "err_invalid_payload", domain: "event", labelFr: "Contenu invalide", systemTriggered: false },
  { handle: "err_future_event_date", domain: "event", labelFr: "Date future corrigee", systemTriggered: true },
  { handle: "err_wrong_event_handle", domain: "event", labelFr: "Type d'evenement incorrect", systemTriggered: false },
  { handle: "err_cross_org_assignment", domain: "task,incident", labelFr: "Assignation inter-organisations", systemTriggered: false },
  { handle: "err_team_department_mismatch", domain: "user", labelFr: "Equipe/departement incoherent", systemTriggered: false },
  { handle: "err_pipeline_stage_regression", domain: "lead,opportunity", labelFr: "Regression de pipeline", systemTriggered: false },
  { handle: "err_kpi_target_conflict", domain: "kpi_target", labelFr: "Conflit de cible KPI", systemTriggered: false },
  { handle: "err_permission_drift", domain: "user", labelFr: "Derive de permissions", systemTriggered: false },
  { handle: "err_audit_gap", domain: "audit", labelFr: "Lacune d'audit", systemTriggered: true },
];
