import { TRPCError } from "@trpc/server";
import { EntityType, Prisma, RecordStatus } from "@/generated/prisma/client";
import {
  findTransition,
  loadActiveTemplate,
  validateTransition,
} from "@/modules/workflow/engine";
import { toLocalStatus, toStateHandle } from "@/modules/workflow/status-maps";
import type { WorkflowGuardTRPCContext } from "@/modules/workflow/guards/types";
import {
  eventInputSchema,
  resolveEventSchema,
  type EventInput,
} from "@/shared/schemas";
import type { TRPCContext } from "@/server/trpc/init";
import { validateAndProceed } from "@/server/validation/validate-and-proceed";

type PrismaContextClient = TRPCContext["prisma"];
type IngestPrismaClient = Pick<
  PrismaContextClient,
  | "projectEvent"
  | "clientEvent"
  | "assetEvent"
  | "operationalEvent"
  | "task"
  | "incident"
  | "lead"
  | "opportunity"
  | "project"
  | "client"
  | "asset"
>;

interface IngestEventContext {
  prisma: PrismaContextClient;
  organizationId: string;
  userId: string;
  departmentId: string | null;
  teamId: string | null;
  permissions?: string[];
}

interface IngestEventInput extends EventInput {
  sourceApp?: string;
  payload?: Record<string, unknown>;
  entityType?: string;
  entityId?: string | null;
  projectId?: string;
  clientId?: string;
  assetId?: string;
  [key: string]: unknown;
}

type WorkflowEntitySnapshot = {
  id: string;
  status: string;
  workflowTemplateId: string | null;
};

type BaseEventCreateFields = {
  organizationId: string;
  userId: string;
  createdByUserId: string | null;
  eventHandle: EventInput["eventHandle"];
  sourceModuleHandle: EventInput["sourceModuleHandle"];
  activityTypeId: string;
  departmentId: string;
  teamId: string | null;
  statusId: string;
  workflowStatusId: string | null;
  eventTimestamp: Date;
  eventDate: Date;
  recordStatus: RecordStatus;
  sourceApp: string;
  valueNumeric: number | null;
  unitId: string | null;
  valueText: string | null;
  timezoneOffset?: string;
  sessionId?: string;
  deviceId?: string;
  clientIpAddress?: string;
  languageCode?: string;
  notesInternal?: string;
};

const TIER_1_HANDLES: Record<string, { table: "projectEvent" | "clientEvent" | "assetEvent"; fkField: "projectId" | "clientId" | "assetId" }> = {
  project_update_submitted: { table: "projectEvent", fkField: "projectId" },
  client_interaction_logged: { table: "clientEvent", fkField: "clientId" },
  asset_usage_recorded: { table: "assetEvent", fkField: "assetId" },
};

const HANDLE_TO_ENTITY_TYPE: Record<string, EntityType> = {
  task_created: EntityType.task,
  task_started: EntityType.task,
  task_paused: EntityType.task,
  task_resumed: EntityType.task,
  task_blocked: EntityType.task,
  task_updated: EntityType.task,
  task_completed: EntityType.task,
  task_reopened: EntityType.task,
  incident_reported: EntityType.incident,
  incident_investigation_started: EntityType.incident,
  incident_blocked: EntityType.incident,
  incident_resolved: EntityType.incident,
  incident_closed: EntityType.incident,
  incident_reopened: EntityType.incident,
  lead_created: EntityType.lead,
  lead_qualified: EntityType.lead,
  lead_disqualified: EntityType.lead,
  opportunity_evaluation_started: EntityType.opportunity,
  opportunity_proposal_submitted: EntityType.opportunity,
  opportunity_negotiation_started: EntityType.opportunity,
  opportunity_closed_won: EntityType.opportunity,
  opportunity_closed_lost: EntityType.opportunity,
  attendance_checked_in: EntityType.workforce,
  attendance_checked_out: EntityType.workforce,
  workflow_state_changed: EntityType.governance,
  validation_failed: EntityType.governance,
  validation_passed: EntityType.governance,
  data_corrected: EntityType.governance,
};

const ENTITY_BEARING_FAMILIES: EntityType[] = [
  EntityType.task,
  EntityType.incident,
  EntityType.lead,
  EntityType.opportunity,
];

// Server-derived eventDate — UTC-safe for Abidjan (UTC+0, no DST)
function deriveEventDate(eventTimestamp: string): Date {
  const ts = new Date(eventTimestamp);
  return new Date(Date.UTC(ts.getUTCFullYear(), ts.getUTCMonth(), ts.getUTCDate()));
}

export async function ingestEvent(
  ctx: IngestEventContext,
  input: IngestEventInput,
  tx?: IngestPrismaClient,
) {
  const prismaClient: IngestPrismaClient = tx ?? ctx.prisma;
  const baseValidation = eventInputSchema.safeParse(input);
  if (!baseValidation.success) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Données invalides.",
      cause: baseValidation.error,
    });
  }

  const resolution = resolveEventSchema(input.eventHandle);
  if (resolution) {
    const target = resolution.surface === "payload" ? input.payload : input;
    if (target) {
      const payloadValidation = resolution.schema.safeParse(target);
      if (!payloadValidation.success) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Données de l'événement invalides.",
          cause: payloadValidation.error,
        });
      }
    }
  }

  // Rule 3: No unexpected payload on no-T12 events
  if (!resolution && input.payload && Object.keys(input.payload).length > 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Cet événement n'accepte pas de données supplémentaires.",
    });
  }

  const enrichedData = {
    organizationId: ctx.organizationId,
    userId: ctx.userId,
    createdByUserId: ctx.userId,
    eventDate: deriveEventDate(input.eventTimestamp),
    recordStatus: RecordStatus.active,
  };

  const isTier1 = input.eventHandle in TIER_1_HANDLES;
  const entityType = HANDLE_TO_ENTITY_TYPE[input.eventHandle];

  if (!entityType && !isTier1) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Type d'événement non reconnu.",
    });
  }

  if (
    ENTITY_BEARING_FAMILIES.includes(entityType) &&
    !isTier1 &&
    !input.entityId
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "L'identifiant de l'entité est requis pour ce type d'événement.",
    });
  }

  if (isTier1) {
    const tier1Config = TIER_1_HANDLES[input.eventHandle];
    const fkValue = input[tier1Config.fkField] as string | undefined;
    if (!fkValue) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `L'identifiant ${tier1Config.fkField} est requis pour cet événement.`,
      });
    }

    await verifyEntityTenantScope(
      prismaClient,
      tier1Config.table.replace("Event", ""),
      fkValue,
      ctx.organizationId,
    );
  }

  if (
    !isTier1 &&
    input.entityId &&
    ENTITY_BEARING_FAMILIES.includes(entityType)
  ) {
    await verifyEntityTenantScope(
      prismaClient,
      entityType,
      input.entityId,
      ctx.organizationId,
    );
  }

  if (isTier1) {
    return persistTier1Event(prismaClient, input, enrichedData);
  }

  let newLocalStatus: string | null = null;
  if (input.entityId && input.entityType) {
    const entity = await loadWorkflowEntity(
      prismaClient,
      input.entityType,
      input.entityId,
      ctx.organizationId,
    );

    if (entity?.workflowTemplateId) {
      const currentStateHandle = toStateHandle(input.entityType, entity.status);

      if (currentStateHandle) {
        const template = await loadActiveTemplate(entity.workflowTemplateId, tx);
        const transition = findTransition(
          template.transitions,
          input.eventHandle,
          currentStateHandle,
        );

        if (transition) {
          await validateTransition(transition, {
            entity,
            event: input,
            ctx: {
              ...(ctx as unknown as WorkflowGuardTRPCContext),
              permissions: ctx.permissions ?? [],
            },
          });
          newLocalStatus = toLocalStatus(input.entityType, transition.toState);
        }
      }
    }
  }

  await validateAndProceed({
    entityType: "operational_event",
    action: input.entityId ? "update" : "create",
    data: {
      ...input,
      organizationId: ctx.organizationId,
      eventDate: enrichedData.eventDate,
    } as Record<string, unknown>,
    ctx: { userId: ctx.userId, organizationId: ctx.organizationId },
  });

  const persistedEvent = await persistTier2Event(
    prismaClient,
    input,
    enrichedData,
    entityType,
  );

  if (newLocalStatus && input.entityId && input.entityType) {
    await updateEntityStatus(
      prismaClient,
      input.entityType,
      input.entityId,
      ctx.organizationId,
      newLocalStatus,
    );
  }

  return persistedEvent;
}

async function persistTier1Event(
  prismaClient: IngestPrismaClient,
  input: IngestEventInput,
  enriched: Record<string, unknown>,
) {
  const tier1Config = TIER_1_HANDLES[input.eventHandle];
  const baseFields = buildBaseFields(input, enriched);
  try {
    if (tier1Config.table === "projectEvent") {
      const data: Prisma.ProjectEventUncheckedCreateInput = {
        ...baseFields,
        projectId: String(input.projectId),
        milestoneId: (input.milestoneId as string | undefined) ?? undefined,
        completionPercentage:
          (input.completionPercentage as number | undefined) ?? undefined,
        progressStatusRag: (input.progressStatusRag as string | undefined) ?? undefined,
        progressNotes: (input.progressNotes as string | undefined) ?? undefined,
      };
      return await prismaClient.projectEvent.create({ data });
    }
    if (tier1Config.table === "clientEvent") {
      const data: Prisma.ClientEventUncheckedCreateInput = {
        ...baseFields,
        clientId: String(input.clientId),
        interactionType: (input.interactionType as string | undefined) ?? undefined,
        interactionSubject: (input.interactionSubject as string | undefined) ?? undefined,
        interactionNotes: (input.interactionNotes as string | undefined) ?? undefined,
        sentimentScore: (input.sentimentScore as number | undefined) ?? undefined,
        followUpRequired: (input.followUpRequired as boolean | undefined) ?? undefined,
        followUpDate: input.followUpDate
          ? new Date(String(input.followUpDate))
          : undefined,
      };
      return await prismaClient.clientEvent.create({ data });
    }

    const data: Prisma.AssetEventUncheckedCreateInput = {
      ...baseFields,
      assetId: String(input.assetId),
      quantityUsed: (input.quantityUsed as number | undefined) ?? undefined,
      usageUnitId: (input.usageUnitId as string | undefined) ?? undefined,
      relatedTaskId: (input.relatedTaskId as string | undefined) ?? undefined,
      wastePercentage: (input.wastePercentage as number | undefined) ?? undefined,
    };
    return await prismaClient.assetEvent.create({ data });
  } catch (error) {
    handlePersistenceError(error);
  }
}

async function persistTier2Event(
  prismaClient: IngestPrismaClient,
  input: IngestEventInput,
  enriched: Record<string, unknown>,
  entityType: EntityType,
) {
  const baseFields = buildBaseFields(input, enriched);

  try {
    const data: Prisma.OperationalEventUncheckedCreateInput = {
        ...baseFields,
        entityType,
        entityId: input.entityId ?? null,
        payload: (input.payload as Prisma.InputJsonValue | undefined) ?? undefined,
    };
    return await prismaClient.operationalEvent.create({ data });
  } catch (error) {
    handlePersistenceError(error);
  }
}

function buildBaseFields(
  input: IngestEventInput,
  enriched: Record<string, unknown>,
): BaseEventCreateFields {
  return {
    organizationId: enriched.organizationId as string,
    userId: enriched.userId as string,
    createdByUserId: enriched.createdByUserId as string | null,
    eventHandle: input.eventHandle,
    sourceModuleHandle: input.sourceModuleHandle,
    activityTypeId: input.activityTypeId,
    departmentId: input.departmentId,
    teamId: input.teamId ?? null,
    statusId: input.statusId,
    workflowStatusId: input.workflowStatusId ?? null,
    eventTimestamp: new Date(input.eventTimestamp),
    eventDate: enriched.eventDate as Date,
    recordStatus: enriched.recordStatus as RecordStatus,
    sourceApp: input.sourceApp ?? "web_portal",
    valueNumeric: input.valueNumeric ?? null,
    unitId: input.unitId ?? null,
    valueText: input.valueText ?? null,
    timezoneOffset: input.timezoneOffset ?? undefined,
    sessionId: input.sessionId ?? undefined,
    deviceId: input.deviceId ?? undefined,
    clientIpAddress: input.clientIpAddress ?? undefined,
    languageCode: input.languageCode ?? undefined,
    notesInternal: input.notesInternal ?? undefined,
  };
}

async function loadWorkflowEntity(
  prisma: IngestPrismaClient,
  entityType: string,
  entityId: string,
  organizationId: string,
): Promise<WorkflowEntitySnapshot | null> {
  const where = { id: entityId, organizationId };
  if (entityType === "task") {
    return prisma.task.findFirst({
      where,
      select: { id: true, status: true, workflowTemplateId: true },
    });
  }
  if (entityType === "incident") {
    return prisma.incident.findFirst({
      where,
      select: { id: true, status: true, workflowTemplateId: true },
    });
  }
  if (entityType === "lead") {
    return prisma.lead.findFirst({
      where,
      select: { id: true, status: true, workflowTemplateId: true },
    });
  }
  if (entityType === "opportunity") {
    return prisma.opportunity.findFirst({
      where,
      select: { id: true, status: true, workflowTemplateId: true },
    });
  }
  return null;
}

async function updateEntityStatus(
  prisma: IngestPrismaClient,
  entityType: string,
  entityId: string,
  organizationId: string,
  newStatus: string,
) {
  const where = { id: entityId, organizationId };
  if (entityType === "task") {
    await prisma.task.updateMany({ where, data: { status: newStatus } });
    return;
  }
  if (entityType === "incident") {
    await prisma.incident.updateMany({ where, data: { status: newStatus } });
    return;
  }
  if (entityType === "lead") {
    await prisma.lead.updateMany({ where, data: { status: newStatus } });
    return;
  }
  if (entityType === "opportunity") {
    await prisma.opportunity.updateMany({ where, data: { status: newStatus } });
  }
}

async function verifyEntityTenantScope(
  prisma: IngestPrismaClient,
  entityName: string,
  entityId: string,
  organizationId: string,
) {
  const where = { id: entityId, organizationId };

  if (entityName === "task") {
    const entity = await prisma.task.findFirst({ where, select: { id: true } });
    if (!entity) throwEntityNotFound();
    return;
  }
  if (entityName === "incident") {
    const entity = await prisma.incident.findFirst({ where, select: { id: true } });
    if (!entity) throwEntityNotFound();
    return;
  }
  if (entityName === "lead") {
    const entity = await prisma.lead.findFirst({ where, select: { id: true } });
    if (!entity) throwEntityNotFound();
    return;
  }
  if (entityName === "opportunity") {
    const entity = await prisma.opportunity.findFirst({ where, select: { id: true } });
    if (!entity) throwEntityNotFound();
    return;
  }
  if (entityName === "project") {
    const entity = await prisma.project.findFirst({ where, select: { id: true } });
    if (!entity) throwEntityNotFound();
    return;
  }
  if (entityName === "client") {
    const entity = await prisma.client.findFirst({ where, select: { id: true } });
    if (!entity) throwEntityNotFound();
    return;
  }
  if (entityName === "asset") {
    const entity = await prisma.asset.findFirst({ where, select: { id: true } });
    if (!entity) throwEntityNotFound();
  }
}

function throwEntityNotFound(): never {
  throw new TRPCError({
    code: "NOT_FOUND",
    message: "L'entité référencée est introuvable.",
  });
}

function handlePersistenceError(error: unknown): never {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "P2002"
  ) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "Un événement similaire existe déjà.",
    });
  }

  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Une erreur inattendue s'est produite.",
    cause: error,
  });
}
