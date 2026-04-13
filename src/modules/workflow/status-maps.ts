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

const STATUS_MAPS: Record<string, EntityStatusMaps> = {
  task: TASK_STATUS_MAP,
  incident: INCIDENT_STATUS_MAP,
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
