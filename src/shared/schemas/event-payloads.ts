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

const baseIngestionSchema = z.object({
  sessionId: z.uuid().optional(),
  deviceId: z.string().max(255).optional(),
  clientIpAddress: z.string().optional(),
  timezoneOffset: z.string().regex(/^[+-]\d{2}:\d{2}$/).optional(),
  languageCode: z.string().length(2).optional(),
  notesInternal: z.string().max(2000).optional(),
});

// ============================================================================
// TASK MODULE — operational_task_execution (8 events, 42 fields)
// ============================================================================

const taskCreatedPayloadBase = z.object({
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
export const taskCreatedPayloadSchema =
  taskCreatedPayloadBase.merge(baseIngestionSchema);
export type TaskCreatedPayload = z.infer<typeof taskCreatedPayloadSchema>;

const taskStartedPayloadBase = z.object({
  taskId: z.uuid(),
  startTimestamp: z.iso.datetime(),
  locationData: z.record(z.string(), z.unknown()).optional(), // GeoJSON object
});
export const taskStartedPayloadSchema =
  taskStartedPayloadBase.merge(baseIngestionSchema);
export type TaskStartedPayload = z.infer<typeof taskStartedPayloadSchema>;

const taskPausedPayloadBase = z.object({
  taskId: z.uuid(),
  pauseTimestamp: z.iso.datetime(),
  pauseReason: z.string().max(500).optional(),
  pauseReasonCategory: z.enum(["break", "awaiting_input", "priority_shift"]),
});
export const taskPausedPayloadSchema =
  taskPausedPayloadBase.merge(baseIngestionSchema);
export type TaskPausedPayload = z.infer<typeof taskPausedPayloadSchema>;

const taskResumedPayloadBase = z.object({
  taskId: z.uuid(),
  resumeTimestamp: z.iso.datetime(),
  resumedFromState: z.enum(["paused", "blocked"]),
});
export const taskResumedPayloadSchema =
  taskResumedPayloadBase.merge(baseIngestionSchema);
export type TaskResumedPayload = z.infer<typeof taskResumedPayloadSchema>;

const taskBlockedPayloadBase = z.object({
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
export const taskBlockedPayloadSchema =
  taskBlockedPayloadBase.merge(baseIngestionSchema);
export type TaskBlockedPayload = z.infer<typeof taskBlockedPayloadSchema>;

const taskUpdatedPayloadBase = z.object({
  taskId: z.uuid(),
  changeType: z.enum(["assignment", "priority", "deadline", "description"]),
  previousValue: z.string().optional(),
  newValue: z.string().optional(),
});
export const taskUpdatedPayloadSchema =
  taskUpdatedPayloadBase.merge(baseIngestionSchema);
export type TaskUpdatedPayload = z.infer<typeof taskUpdatedPayloadSchema>;

const taskCompletedPayloadBase = z.object({
  taskId: z.uuid(),
  completionTimestamp: z.iso.datetime(),
  actualTimeMinutes: z.number().int().positive(),
  completionValidationStatus: z.enum(["pending", "validated", "rejected"]),
  qualityRatingScore: z.number().int().min(1).max(5).optional(),
  completionNotes: z.string().max(2000).optional(),
});
export const taskCompletedPayloadSchema =
  taskCompletedPayloadBase.merge(baseIngestionSchema);
export type TaskCompletedPayload = z.infer<typeof taskCompletedPayloadSchema>;

const taskReopenedPayloadBase = z.object({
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
export const taskReopenedPayloadSchema =
  taskReopenedPayloadBase.merge(baseIngestionSchema);
export type TaskReopenedPayload = z.infer<typeof taskReopenedPayloadSchema>;

// ============================================================================
// ATTENDANCE MODULE — attendance_workforce_tracking (2 events, 8 fields)
// ============================================================================

const attendanceCheckedInPayloadBase = z.object({
  attendanceId: z.uuid(),
  checkInTimestamp: z.iso.datetime(),
  shiftId: z.uuid().optional(),
  siteLocationId: z.uuid().optional(),
});
export const attendanceCheckedInPayloadSchema =
  attendanceCheckedInPayloadBase.merge(baseIngestionSchema);
export type AttendanceCheckedInPayload = z.infer<
  typeof attendanceCheckedInPayloadSchema
>;

const attendanceCheckedOutPayloadBase = z.object({
  attendanceId: z.uuid(),
  checkOutTimestamp: z.iso.datetime(),
  workedHours: z.number().positive().max(24),
  overtimeFlag: z.boolean().optional(),
});
export const attendanceCheckedOutPayloadSchema =
  attendanceCheckedOutPayloadBase.merge(baseIngestionSchema);
export type AttendanceCheckedOutPayload = z.infer<
  typeof attendanceCheckedOutPayloadSchema
>;

// ============================================================================
// INCIDENT MODULE — incident_issue_reporting (6 events, 22 fields)
// ============================================================================

const incidentReportedPayloadBase = z.object({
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
export const incidentReportedPayloadSchema =
  incidentReportedPayloadBase.merge(baseIngestionSchema);
export type IncidentReportedPayload = z.infer<
  typeof incidentReportedPayloadSchema
>;

const incidentInvestigationStartedPayloadBase = z.object({
  incidentId: z.uuid(),
  investigationStartTimestamp: z.iso.datetime(),
  assignedInvestigatorId: z.uuid(),
});
export const incidentInvestigationStartedPayloadSchema =
  incidentInvestigationStartedPayloadBase.merge(baseIngestionSchema);
export type IncidentInvestigationStartedPayload = z.infer<
  typeof incidentInvestigationStartedPayloadSchema
>;

const incidentBlockedPayloadBase = z.object({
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
export const incidentBlockedPayloadSchema =
  incidentBlockedPayloadBase.merge(baseIngestionSchema);
export type IncidentBlockedPayload = z.infer<
  typeof incidentBlockedPayloadSchema
>;

const incidentResolvedPayloadBase = z.object({
  incidentId: z.uuid(),
  resolutionTimestamp: z.iso.datetime(),
  resolutionDescription: z.string().min(10).max(2000),
  estimatedLossValue: z.number().nonnegative().optional(),
});
export const incidentResolvedPayloadSchema =
  incidentResolvedPayloadBase.merge(baseIngestionSchema);
export type IncidentResolvedPayload = z.infer<
  typeof incidentResolvedPayloadSchema
>;

const incidentClosedPayloadBase = z.object({
  incidentId: z.uuid(),
  closureTimestamp: z.iso.datetime(),
  closureValidationStatus: z.enum(["validated", "requires_review"]),
});
export const incidentClosedPayloadSchema =
  incidentClosedPayloadBase.merge(baseIngestionSchema);
export type IncidentClosedPayload = z.infer<
  typeof incidentClosedPayloadSchema
>;

const incidentReopenedPayloadBase = z.object({
  incidentId: z.uuid(),
  reopenTimestamp: z.iso.datetime(),
  reopenReason: z.string().min(1).max(1000),
});
export const incidentReopenedPayloadSchema =
  incidentReopenedPayloadBase.merge(baseIngestionSchema);
export type IncidentReopenedPayload = z.infer<
  typeof incidentReopenedPayloadSchema
>;

// ============================================================================
// COMMERCIAL MODULE — lead_opportunity_tracking (8 events, 28 fields)
// ============================================================================

const leadCreatedPayloadBase = z.object({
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
export const leadCreatedPayloadSchema =
  leadCreatedPayloadBase.merge(baseIngestionSchema);
export type LeadCreatedPayload = z.infer<typeof leadCreatedPayloadSchema>;

const leadQualifiedPayloadBase = z.object({
  leadId: z.uuid(),
  qualificationTimestamp: z.iso.datetime(),
  qualificationCriteriaMet: z.string().min(1).max(1000),
});
export const leadQualifiedPayloadSchema =
  leadQualifiedPayloadBase.merge(baseIngestionSchema);
export type LeadQualifiedPayload = z.infer<typeof leadQualifiedPayloadSchema>;

const leadDisqualifiedPayloadBase = z.object({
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
export const leadDisqualifiedPayloadSchema =
  leadDisqualifiedPayloadBase.merge(baseIngestionSchema);
export type LeadDisqualifiedPayload = z.infer<
  typeof leadDisqualifiedPayloadSchema
>;

const opportunityEvaluationStartedPayloadBase = z.object({
  opportunityId: z.uuid(),
  evaluationStartTimestamp: z.iso.datetime(),
  assignedAccountManagerId: z.uuid(),
});
export const opportunityEvaluationStartedPayloadSchema =
  opportunityEvaluationStartedPayloadBase.merge(baseIngestionSchema);
export type OpportunityEvaluationStartedPayload = z.infer<
  typeof opportunityEvaluationStartedPayloadSchema
>;

const opportunityProposalSubmittedPayloadBase = z.object({
  opportunityId: z.uuid(),
  proposalTimestamp: z.iso.datetime(),
  proposalValue: z.number().positive(),
  proposalCurrencyId: z.string().optional(),
});
export const opportunityProposalSubmittedPayloadSchema =
  opportunityProposalSubmittedPayloadBase.merge(baseIngestionSchema);
export type OpportunityProposalSubmittedPayload = z.infer<
  typeof opportunityProposalSubmittedPayloadSchema
>;

const opportunityNegotiationStartedPayloadBase = z.object({
  opportunityId: z.uuid(),
  negotiationStartTimestamp: z.iso.datetime(),
});
export const opportunityNegotiationStartedPayloadSchema =
  opportunityNegotiationStartedPayloadBase.merge(baseIngestionSchema);
export type OpportunityNegotiationStartedPayload = z.infer<
  typeof opportunityNegotiationStartedPayloadSchema
>;

const opportunityClosedWonPayloadBase = z.object({
  opportunityId: z.uuid(),
  closeTimestamp: z.iso.datetime(),
  finalDealValue: z.number().positive(),
  dealCurrencyId: z.string().optional(),
});
export const opportunityClosedWonPayloadSchema =
  opportunityClosedWonPayloadBase.merge(baseIngestionSchema);
export type OpportunityClosedWonPayload = z.infer<
  typeof opportunityClosedWonPayloadSchema
>;

const opportunityClosedLostPayloadBase = z.object({
  opportunityId: z.uuid(),
  lossTimestamp: z.iso.datetime(),
  lossReasonCategory: z.enum(["price", "competitor", "timing", "scope"]),
});
export const opportunityClosedLostPayloadSchema =
  opportunityClosedLostPayloadBase.merge(baseIngestionSchema);
export type OpportunityClosedLostPayload = z.infer<
  typeof opportunityClosedLostPayloadSchema
>;

// ============================================================================
// CLIENT MODULE — client_interaction_tracking (1 event, 7 fields)
// ============================================================================

const clientInteractionLoggedPayloadBase = z.object({
  clientId: z.uuid(),
  interactionType: z.enum(["call", "meeting", "visit", "email", "whatsapp"]),
  interactionSubject: z.string().max(200).optional(),
  interactionNotes: z.string().max(2000).optional(),
  sentimentScore: z.number().int().min(1).max(5).optional(),
  followUpRequired: z.boolean().optional(),
  followUpDate: z.string().date().optional(),
});
export const clientInteractionLoggedPayloadSchema =
  clientInteractionLoggedPayloadBase.merge(baseIngestionSchema);
export type ClientInteractionLoggedPayload = z.infer<
  typeof clientInteractionLoggedPayloadSchema
>;

// ============================================================================
// PROJECT MODULE — project_initiative_tracking (1 event, 5 fields)
// ============================================================================

const projectUpdateSubmittedPayloadBase = z.object({
  projectId: z.uuid(),
  milestoneId: z.uuid().optional(),
  completionPercentage: z.number().min(0).max(100),
  progressStatusRag: z.enum(["red", "amber", "green"]),
  progressNotes: z.string().max(2000).optional(),
});
export const projectUpdateSubmittedPayloadSchema =
  projectUpdateSubmittedPayloadBase.merge(baseIngestionSchema);
export type ProjectUpdateSubmittedPayload = z.infer<
  typeof projectUpdateSubmittedPayloadSchema
>;

// ============================================================================
// RESOURCE MODULE — resource_asset_usage_tracking (1 event, 5 fields)
// ============================================================================

const assetUsageRecordedPayloadBase = z.object({
  assetId: z.uuid(),
  quantityUsed: z.number().positive(),
  usageUnitId: z.string(),
  relatedTaskId: z.uuid().optional(),
  wastePercentage: z.number().min(0).max(100).optional(),
});
export const assetUsageRecordedPayloadSchema =
  assetUsageRecordedPayloadBase.merge(baseIngestionSchema);
export type AssetUsageRecordedPayload = z.infer<
  typeof assetUsageRecordedPayloadSchema
>;

// ============================================================================
// GOVERNANCE — data_quality_monitoring (3 events, 12 fields)
// workflow_state_changed is a meta-event with NO payload schema
// ============================================================================

const validationFailedPayloadBase = z.object({
  validationRuleId: z.uuid(),
  affectedFieldHandle: z.string().min(1),
  validationMessage: z.string().min(1).max(500),
  sourceFormHandle: z.string().optional(),
});
export const validationFailedPayloadSchema =
  validationFailedPayloadBase.merge(baseIngestionSchema);
export type ValidationFailedPayload = z.infer<
  typeof validationFailedPayloadSchema
>;

const validationPassedPayloadBase = z.object({
  validationRuleId: z.uuid(),
  affectedFieldHandle: z.string().min(1),
  validationResult: z.enum(["passed", "passed_with_warning"]),
});
export const validationPassedPayloadSchema =
  validationPassedPayloadBase.merge(baseIngestionSchema);
export type ValidationPassedPayload = z.infer<
  typeof validationPassedPayloadSchema
>;

const dataCorrectedPayloadBase = z.object({
  correctionId: z.uuid(),
  correctedRecordId: z.uuid(),
  affectedFieldHandle: z.string().min(1),
  correctingActorId: z.uuid(),
  correctionTimestamp: z.iso.datetime(),
});
export const dataCorrectedPayloadSchema =
  dataCorrectedPayloadBase.merge(baseIngestionSchema);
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
