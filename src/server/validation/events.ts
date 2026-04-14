import type { ValidationResult } from "@/shared/types/validation";

interface EventContext {
  userId: string;
  organizationId: string;
}

/** Generate a validation_failed event for KPI 18 tracking (§7.2.5) */
export function buildValidationFailedEvent(
  failure: ValidationResult,
  entityType: string,
  attemptedData: Record<string, unknown>,
  ctx: EventContext,
) {
  return {
    eventHandle: "validation_failed" as const,
    eventDate: new Date().toISOString(),
    organizationId: ctx.organizationId,
    createdByUserId: ctx.userId,
    payload: {
      validationRule: failure.ruleHandle,
      affectedField: failure.affectedField ?? null,
      sourceForm: entityType,
      attemptedValue: failure.affectedField
        ? String(resolveNestedValue(attemptedData, failure.affectedField) ?? "")
        : null,
      messageFr: failure.messageFr,
    },
  };
}

function resolveNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

/** Generate a validation_passed event for KPI 18 tracking (§7.2.5) */
export function buildValidationPassedEvent(ctx: EventContext) {
  return {
    eventHandle: "validation_passed" as const,
    eventDate: new Date().toISOString(),
    organizationId: ctx.organizationId,
    createdByUserId: ctx.userId,
    payload: {
      validationRule: "batch",
      batchSize: 1,
    },
  };
}
