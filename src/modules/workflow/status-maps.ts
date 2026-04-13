// src/modules/workflow/status-maps.ts
//
// Bidirectional mapping between entity local status values
// and WorkflowTemplate state handles.

export type EntityStatusMaps = {
  toStateHandle: Record<string, string>;
  toLocalStatus: Record<string, string>;
};

const TASK_STATUS_MAP: EntityStatusMaps = {
  toStateHandle: {
    created: "state_created",
    active: "state_in_progress",
    paused: "state_paused",
    blocked: "state_blocked",
    completed: "state_completed",
    reopened: "state_reopened",
  },
  toLocalStatus: {
    state_created: "created",
    state_in_progress: "active",
    state_paused: "paused",
    state_blocked: "blocked",
    state_completed: "completed",
    state_reopened: "reopened",
  },
};

const INCIDENT_STATUS_MAP: EntityStatusMaps = {
  toStateHandle: {
    reported: "state_created",
    investigating: "state_in_progress",
    blocked: "state_blocked",
    resolved: "state_completed",
    closed: "state_closed",
    reopened: "state_reopened",
  },
  toLocalStatus: {
    state_created: "reported",
    state_in_progress: "investigating",
    state_blocked: "blocked",
    state_completed: "resolved",
    state_closed: "closed",
    state_reopened: "reopened",
  },
};

const LEAD_STATUS_MAP: EntityStatusMaps = {
  toStateHandle: {
    created: "state_lead_captured",
    under_review: "state_lead_under_review",
    qualified: "state_lead_qualified",
    disqualified: "state_lead_disqualified",
  },
  toLocalStatus: {
    state_lead_captured: "created",
    state_lead_under_review: "under_review",
    state_lead_qualified: "qualified",
    state_lead_disqualified: "disqualified",
  },
};

const OPPORTUNITY_STATUS_MAP: EntityStatusMaps = {
  toStateHandle: {
    evaluation: "state_opportunity_evaluation",
    proposal: "state_opportunity_proposal",
    negotiation: "state_opportunity_negotiation",
    closed_won: "state_opportunity_closed_won",
    closed_lost: "state_opportunity_closed_lost",
  },
  toLocalStatus: {
    state_opportunity_evaluation: "evaluation",
    state_opportunity_proposal: "proposal",
    state_opportunity_negotiation: "negotiation",
    state_opportunity_closed_won: "closed_won",
    state_opportunity_closed_lost: "closed_lost",
  },
};

const STATUS_MAPS: Record<string, EntityStatusMaps> = {
  task: TASK_STATUS_MAP,
  incident: INCIDENT_STATUS_MAP,
  lead: LEAD_STATUS_MAP,
  opportunity: OPPORTUNITY_STATUS_MAP,
};

export function toStateHandle(
  entityType: string,
  localStatus: string,
): string | null {
  return STATUS_MAPS[entityType]?.toStateHandle[localStatus] ?? null;
}

export function toLocalStatus(
  entityType: string,
  stateHandle: string,
): string | null {
  return STATUS_MAPS[entityType]?.toLocalStatus[stateHandle] ?? null;
}
