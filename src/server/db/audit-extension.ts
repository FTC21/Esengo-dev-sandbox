import { Prisma } from "@/generated/prisma/client";
import type { PrismaClient } from "@/generated/prisma/client";
import { createAuditEntry } from "@/server/audit/create-entry";
import { computeChangedFields, redactSensitiveFields } from "@/server/audit/diff";
import type { AuditAction } from "@/shared/types/audit";

const SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000000";

const AUDITABLE_MODELS = [
  "Task",
  "Incident",
  "Lead",
  "Opportunity",
  "User",
  "Team",
  "Department",
  "Organization",
  "OperationalEvent",
  "Signal",
  "KpiTarget",
  "Notification",
] as const;

type AuditableModel = (typeof AUDITABLE_MODELS)[number];

function isAuditable(model: string): model is AuditableModel {
  return AUDITABLE_MODELS.includes(model as AuditableModel);
}

function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (char, index) => `${index > 0 ? "_" : ""}${char.toLowerCase()}`);
}

function toRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object") return {};
  return value as Record<string, unknown>;
}

function getStringField(value: Record<string, unknown>, key: string): string | null {
  const field = value[key];
  return typeof field === "string" && field.length > 0 ? field : null;
}

function deriveOrganizationId(before: Record<string, unknown>, after: Record<string, unknown>): string | null {
  return getStringField(after, "organizationId") ?? getStringField(before, "organizationId");
}

function deriveActorId(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  inputData: Record<string, unknown>,
): string {
  return (
    getStringField(inputData, "performedByUserId") ??
    getStringField(inputData, "updatedByUserId") ??
    getStringField(inputData, "createdByUserId") ??
    getStringField(inputData, "userId") ??
    getStringField(after, "updatedByUserId") ??
    getStringField(after, "createdByUserId") ??
    getStringField(after, "userId") ??
    getStringField(before, "updatedByUserId") ??
    getStringField(before, "createdByUserId") ??
    getStringField(before, "userId") ??
    SYSTEM_USER_ID
  );
}

function deriveAction(before: Record<string, unknown>, after: Record<string, unknown>): AuditAction {
  const wasActive = getStringField(before, "recordStatus") === "active";
  const isSoftDeleted =
    getStringField(after, "recordStatus") === "logically_deleted" ||
    getStringField(after, "recordStatus") === "archived";

  return wasActive && isSoftDeleted ? "SOFT_DELETE" : "UPDATE";
}

async function findBeforeRecord(db: PrismaClient, model: AuditableModel, where: unknown): Promise<unknown> {
  switch (model) {
    case "Task":
      return db.task.findFirst({ where: where as never });
    case "Incident":
      return db.incident.findFirst({ where: where as never });
    case "Lead":
      return db.lead.findFirst({ where: where as never });
    case "Opportunity":
      return db.opportunity.findFirst({ where: where as never });
    case "User":
      return db.user.findFirst({ where: where as never });
    case "Team":
      return db.team.findFirst({ where: where as never });
    case "Department":
      return db.department.findFirst({ where: where as never });
    case "Organization":
      return db.organization.findFirst({ where: where as never });
    case "OperationalEvent":
      return db.operationalEvent.findFirst({ where: where as never });
    case "Signal":
      return db.signal.findFirst({ where: where as never });
    case "KpiTarget":
      return db.kpiTarget.findFirst({ where: where as never });
    case "Notification":
      return db.notification.findFirst({ where: where as never });
  }
}

export function createAuditExtension(db: PrismaClient) {
  return Prisma.defineExtension({
    name: "auditExtension",
    query: {
      $allModels: {
        async create({ model, args, query }) {
          const result = await query(args);
          if (!isAuditable(model)) return result;

          const after = toRecord(result);
          await createAuditEntry(db, {
            tableName: toSnakeCase(model),
            recordId: String(after.id ?? ""),
            action: "CREATE",
            changedFields: null,
            organizationId: deriveOrganizationId({}, after),
            performedByUserId: deriveActorId({}, after, toRecord((args as { data?: unknown }).data)),
          });

          return result;
        },

        async update({ model, args, query }) {
          if (!isAuditable(model)) return query(args);

          const beforeRecord = await findBeforeRecord(db, model, (args as { where?: unknown }).where);
          const result = await query(args);
          if (!beforeRecord) return result;

          const before = toRecord(beforeRecord);
          const after = toRecord(result);

          const diff = computeChangedFields(before, after);
          if (!diff) return result;

          await createAuditEntry(db, {
            tableName: toSnakeCase(model),
            recordId: String(after.id ?? ""),
            action: deriveAction(before, after),
            changedFields: redactSensitiveFields(diff),
            organizationId: deriveOrganizationId(before, after),
            performedByUserId: deriveActorId(before, after, toRecord((args as { data?: unknown }).data)),
          });

          return result;
        },
      },
    },
  });
}
