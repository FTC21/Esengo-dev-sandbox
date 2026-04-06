// ============================================================================
// BIS PLATFORM — Zod Payload Schemas (MSDM Table 12)
// ============================================================================
// Source: MSDM Table 12 — Event-Specific Field Registry (A+ Locked)
// Pattern: CONVENTIONS.md C5 — Zod-First Payload Validation
// Location: /src/shared/schemas/event-payloads.ts
//
// Rules:
//   - One schema per event_handle for its Table 12 payload fields
//   - Field names use camelCase (per CONVENTIONS A3), matching JSONB keys
//   - Types inferred from Zod — never manually defined as separate interfaces
//   - Validated at tRPC layer BEFORE persistence, not after
//   - 128 fields across 30 event handles (workflow_state_changed = meta-event, no payload)
// ============================================================================

import { z } from "zod";

// ============================================================================
// TASK MODULE — operational_task_execution (8 events, 42 fields)
// ============================================================================

export const taskCreatedPayloadSchema = z.object({
  taskId: z.uuid(),
  taskTitle: z.string().min(1).max(200),
  taskDescription: z.string().max(2000).optional(),
  taskCategory: z.enum([
    "property_visit",
    "client_meeting",
    "contract_preparation",
    "market_research",
    "property_listing",
    "administrative",
    "maintenance_coordination",
    "payment_follow_up",
  ]),
  priorityLevel: z.enum(["low", "medium", "high", "critical"]),
  assignedUserId: z.uuid(),
  dueDate: z.string().date(),
  estimatedTimeMinutes: z.number().int().positive().optional(),
  targetCompletionTimestamp: z.iso.datetime().optional(),
  isBillable: z.boolean().optional(),
});
export type TaskCreatedPayload = z.infer<typeof taskCreatedPayloadSchema>;

export const taskStartedPayloadSchema = z.object({
  taskId: z.uuid(),
  startTimestamp: z.iso.datetime(),
  locationData: z.record(z.string(), z.unknown()).optional(), // GeoJSON object
});
export type TaskStartedPayload = z.infer<typeof taskStartedPayloadSchema>;

export const taskPausedPayloadSchema = z.object({
  taskId: z.uuid(),
  pauseTimestamp: z.iso.datetime(),
  pauseReason: z.string().max(500).optional(),
  pauseReasonCategory: z.enum(["break", "awaiting_input", "priority_shift"]),
});
export type TaskPausedPayload = z.infer<typeof taskPausedPayloadSchema>;

export const taskResumedPayloadSchema = z.object({
  taskId: z.uuid(),
  resumeTimestamp: z.iso.datetime(),
  resumedFromState: z.enum(["paused", "blocked"]),
});
export type TaskResumedPayload = z.infer<typeof taskResumedPayloadSchema>;

export const taskBlockedPayloadSchema = z.object({
  taskId: z.uuid(),
  blockTimestamp: z.iso.datetime(),
  blockedReason: z.string().max(500).optional(),
  blockedReasonCategory: z.enum([
    "dependency",
    "resource_gap",
    "client_delay",
    "approval_pending",
    "external_constraint",
  ]),
  blockingEntityType: z.enum(["user", "dept", "client", "system"]).optional(),
  blockingEntityId: z.uuid().optional(),
  relatedIncidentId: z.uuid().optional(),
  impactScore: z.number().int().min(1).max(5).optional(),
});
export type TaskBlockedPayload = z.infer<typeof taskBlockedPayloadSchema>;

export const taskUpdatedPayloadSchema = z.object({
  taskId: z.uuid(),
  changeType: z.enum(["assignment", "priority", "deadline", "description"]),
  previousValue: z.string().optional(),
  newValue: z.string().optional(),
});
export type TaskUpdatedPayload = z.infer<typeof taskUpdatedPayloadSchema>;

export const taskCompletedPayloadSchema = z.object({
  taskId: z.uuid(),
  completionTimestamp: z.iso.datetime(),
  actualTimeMinutes: z.number().int().positive(),
  completionValidationStatus: z.enum(["pending", "validated", "rejected"]),
  qualityRatingScore: z.number().int().min(1).max(5).optional(),
  completionNotes: z.string().max(2000).optional(),
});
export type TaskCompletedPayload = z.infer<typeof taskCompletedPayloadSchema>;

export const taskReopenedPayloadSchema = z.object({
  taskId: z.uuid(),
  reopenTimestamp: z.iso.datetime(),
  reopenReason: z.string().min(1).max(1000),
  reworkCategory: z.enum([
    "quality_issue",
    "incomplete_work",
    "scope_change",
    "client_feedback",
  ]).optional(),
});
export type TaskReopenedPayload = z.infer<typeof taskReopenedPayloadSchema>;

// ============================================================================
// ATTENDANCE MODULE — attendance_workforce_tracking (2 events, 8 fields)
// ============================================================================

export const attendanceCheckedInPayloadSchema = z.object({
  attendanceId: z.uuid(),
  checkInTimestamp: z.iso.datetime(),
  shiftId: z.uuid().optional(),
  siteLocationId: z.uuid().optional(),
});
export type AttendanceCheckedInPayload = z.infer<
  typeof attendanceCheckedInPayloadSchema
>;

export const attendanceCheckedOutPayloadSchema = z.object({
  attendanceId: z.uuid(),
  checkOutTimestamp: z.iso.datetime(),
  workedHours: z.number().positive().max(24),
  overtimeFlag: z.boolean().optional(),
});
export type AttendanceCheckedOutPayload = z.infer<
  typeof attendanceCheckedOutPayloadSchema
>;

// ============================================================================
// INCIDENT MODULE — incident_issue_reporting (6 events, 22 fields)
// ============================================================================

export const incidentReportedPayloadSchema = z.object({
  incidentId: z.uuid(),
  severityLevel: z.enum(["low", "medium", "high", "critical"]),
  incidentCategory: z.enum([
    "maintenance",
    "security",
    "safety",
    "compliance",
    "operational",
  ]),
  incidentDescription: z.string().min(10).max(2000),
  incidentPhotoAttachment: z.string().url().optional(), // File URL after upload
});
export type IncidentReportedPayload = z.infer<
  typeof incidentReportedPayloadSchema
>;

export const incidentInvestigationStartedPayloadSchema = z.object({
  incidentId: z.uuid(),
  investigationStartTimestamp: z.iso.datetime(),
  assignedInvestigatorId: z.uuid(),
});
export type IncidentInvestigationStartedPayload = z.infer<
  typeof incidentInvestigationStartedPayloadSchema
>;

export const incidentBlockedPayloadSchema = z.object({
  incidentId: z.uuid(),
  blockTimestamp: z.iso.datetime(),
  blockedReasonCategory: z.enum([
    "resource_gap",
    "dependency",
    "external_constraint",
    "approval_pending",
  ]),
  escalationRequired: z.boolean().optional(),
});
export type IncidentBlockedPayload = z.infer<
  typeof incidentBlockedPayloadSchema
>;

export const incidentResolvedPayloadSchema = z.object({
  incidentId: z.uuid(),
  resolutionTimestamp: z.iso.datetime(),
  resolutionDescription: z.string().min(10).max(2000),
  estimatedLossValue: z.number().nonnegative().optional(),
});
export type IncidentResolvedPayload = z.infer<
  typeof incidentResolvedPayloadSchema
>;

export const incidentClosedPayloadSchema = z.object({
  incidentId: z.uuid(),
  closureTimestamp: z.iso.datetime(),
  closureValidationStatus: z.enum(["validated", "requires_review"]),
});
export type IncidentClosedPayload = z.infer<
  typeof incidentClosedPayloadSchema
>;

export const incidentReopenedPayloadSchema = z.object({
  incidentId: z.uuid(),
  reopenTimestamp: z.iso.datetime(),
  reopenReason: z.string().min(1).max(1000),
});
export type IncidentReopenedPayload = z.infer<
  typeof incidentReopenedPayloadSchema
>;

// ============================================================================
// COMMERCIAL MODULE — lead_opportunity_tracking (8 events, 28 fields)
// ============================================================================

export const leadCreatedPayloadSchema = z.object({
  leadId: z.uuid(),
  sourceChannel: z.enum([
    "referral",
    "website",
    "cold_call",
    "social_media",
    "walk_in",
  ]),
  estimatedDealValue: z.number().nonnegative().optional(),
  probabilityPercentage: z.number().min(0).max(100).optional(),
  leadNotes: z.string().max(2000).optional(),
});
export type LeadCreatedPayload = z.infer<typeof leadCreatedPayloadSchema>;

export const leadQualifiedPayloadSchema = z.object({
  leadId: z.uuid(),
  qualificationTimestamp: z.iso.datetime(),
  qualificationCriteriaMet: z.string().min(1).max(1000),
});
export type LeadQualifiedPayload = z.infer<typeof leadQualifiedPayloadSchema>;

export const leadDisqualifiedPayloadSchema = z.object({
  leadId: z.uuid(),
  disqualificationReason: z.enum([
    "budget",
    "timing",
    "scope",
    "competitor",
    "unresponsive",
  ]),
  disqualificationNotes: z.string().max(1000).optional(),
});
export type LeadDisqualifiedPayload = z.infer<
  typeof leadDisqualifiedPayloadSchema
>;

export const opportunityEvaluationStartedPayloadSchema = z.object({
  opportunityId: z.uuid(),
  evaluationStartTimestamp: z.iso.datetime(),
  assignedAccountManagerId: z.uuid(),
});
export type OpportunityEvaluationStartedPayload = z.infer<
  typeof opportunityEvaluationStartedPayloadSchema
>;

export const opportunityProposalSubmittedPayloadSchema = z.object({
  opportunityId: z.uuid(),
  proposalTimestamp: z.iso.datetime(),
  proposalValue: z.number().positive(),
  proposalCurrencyId: z.string().optional(),
});
export type OpportunityProposalSubmittedPayload = z.infer<
  typeof opportunityProposalSubmittedPayloadSchema
>;

export const opportunityNegotiationStartedPayloadSchema = z.object({
  opportunityId: z.uuid(),
  negotiationStartTimestamp: z.iso.datetime(),
});
export type OpportunityNegotiationStartedPayload = z.infer<
  typeof opportunityNegotiationStartedPayloadSchema
>;

export const opportunityClosedWonPayloadSchema = z.object({
  opportunityId: z.uuid(),
  closeTimestamp: z.iso.datetime(),
  finalDealValue: z.number().positive(),
  dealCurrencyId: z.string().optional(),
});
export type OpportunityClosedWonPayload = z.infer<
  typeof opportunityClosedWonPayloadSchema
>;

export const opportunityClosedLostPayloadSchema = z.object({
  opportunityId: z.uuid(),
  lossTimestamp: z.iso.datetime(),
  lossReasonCategory: z.enum(["price", "competitor", "timing", "scope"]),
});
export type OpportunityClosedLostPayload = z.infer<
  typeof opportunityClosedLostPayloadSchema
>;

// ============================================================================
// CLIENT MODULE — client_interaction_tracking (1 event, 7 fields)
// ============================================================================

export const clientInteractionLoggedPayloadSchema = z.object({
  clientId: z.uuid(),
  interactionType: z.enum(["call", "meeting", "visit", "email", "whatsapp"]),
  interactionSubject: z.string().max(200).optional(),
  interactionNotes: z.string().max(2000).optional(),
  sentimentScore: z.number().int().min(1).max(5).optional(),
  followUpRequired: z.boolean().optional(),
  followUpDate: z.string().date().optional(),
});
export type ClientInteractionLoggedPayload = z.infer<
  typeof clientInteractionLoggedPayloadSchema
>;

// ============================================================================
// PROJECT MODULE — project_initiative_tracking (1 event, 5 fields)
// ============================================================================

export const projectUpdateSubmittedPayloadSchema = z.object({
  projectId: z.uuid(),
  milestoneId: z.uuid().optional(),
  completionPercentage: z.number().min(0).max(100),
  progressStatusRag: z.enum(["red", "amber", "green"]),
  progressNotes: z.string().max(2000).optional(),
});
export type ProjectUpdateSubmittedPayload = z.infer<
  typeof projectUpdateSubmittedPayloadSchema
>;

// ============================================================================
// RESOURCE MODULE — resource_asset_usage_tracking (1 event, 5 fields)
// ============================================================================

export const assetUsageRecordedPayloadSchema = z.object({
  assetId: z.uuid(),
  quantityUsed: z.number().positive(),
  usageUnitId: z.string(),
  relatedTaskId: z.uuid().optional(),
  wastePercentage: z.number().min(0).max(100).optional(),
});
export type AssetUsageRecordedPayload = z.infer<
  typeof assetUsageRecordedPayloadSchema
>;

// ============================================================================
// GOVERNANCE — data_quality_monitoring (3 events, 12 fields)
// workflow_state_changed is a meta-event with NO payload schema
// ============================================================================

export const validationFailedPayloadSchema = z.object({
  validationRuleId: z.uuid(),
  affectedFieldHandle: z.string().min(1),
  validationMessage: z.string().min(1).max(500),
  sourceFormHandle: z.string().optional(),
});
export type ValidationFailedPayload = z.infer<
  typeof validationFailedPayloadSchema
>;

export const validationPassedPayloadSchema = z.object({
  validationRuleId: z.uuid(),
  affectedFieldHandle: z.string().min(1),
  validationResult: z.enum(["passed", "passed_with_warning"]),
});
export type ValidationPassedPayload = z.infer<
  typeof validationPassedPayloadSchema
>;

export const dataCorrectedPayloadSchema = z.object({
  correctionId: z.uuid(),
  correctedRecordId: z.uuid(),
  affectedFieldHandle: z.string().min(1),
  correctingActorId: z.uuid(),
  correctionTimestamp: z.iso.datetime(),
});
export type DataCorrectedPayload = z.infer<typeof dataCorrectedPayloadSchema>;

// ============================================================================
// MASTER REGISTRY — Maps event_handle to its Zod schema
// ============================================================================
// Usage in tRPC ingestion:
//   const schema = eventPayloadSchemas[input.eventHandle];
//   if (schema) { const validated = schema.parse(input.payload); }
// ============================================================================

export const eventPayloadSchemas: Record<string, z.ZodTypeAny> = {
  // Task
  task_created: taskCreatedPayloadSchema,
  task_started: taskStartedPayloadSchema,
  task_paused: taskPausedPayloadSchema,
  task_resumed: taskResumedPayloadSchema,
  task_blocked: taskBlockedPayloadSchema,
  task_updated: taskUpdatedPayloadSchema,
  task_completed: taskCompletedPayloadSchema,
  task_reopened: taskReopenedPayloadSchema,

  // Attendance
  attendance_checked_in: attendanceCheckedInPayloadSchema,
  attendance_checked_out: attendanceCheckedOutPayloadSchema,

  // Incident
  incident_reported: incidentReportedPayloadSchema,
  incident_investigation_started: incidentInvestigationStartedPayloadSchema,
  incident_blocked: incidentBlockedPayloadSchema,
  incident_resolved: incidentResolvedPayloadSchema,
  incident_closed: incidentClosedPayloadSchema,
  incident_reopened: incidentReopenedPayloadSchema,

  // Commercial — Lead
  lead_created: leadCreatedPayloadSchema,
  lead_qualified: leadQualifiedPayloadSchema,
  lead_disqualified: leadDisqualifiedPayloadSchema,

  // Commercial — Opportunity
  opportunity_evaluation_started: opportunityEvaluationStartedPayloadSchema,
  opportunity_proposal_submitted: opportunityProposalSubmittedPayloadSchema,
  opportunity_negotiation_started: opportunityNegotiationStartedPayloadSchema,
  opportunity_closed_won: opportunityClosedWonPayloadSchema,
  opportunity_closed_lost: opportunityClosedLostPayloadSchema,

  // Client
  client_interaction_logged: clientInteractionLoggedPayloadSchema,

  // Project
  project_update_submitted: projectUpdateSubmittedPayloadSchema,

  // Resource
  asset_usage_recorded: assetUsageRecordedPayloadSchema,

  // Governance
  validation_failed: validationFailedPayloadSchema,
  validation_passed: validationPassedPayloadSchema,
  data_corrected: dataCorrectedPayloadSchema,

  // workflow_state_changed — meta-event, no payload schema required
};
