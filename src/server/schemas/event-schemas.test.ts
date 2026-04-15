import { describe, expect, it } from "vitest";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

describe("§2.2 Event Input Schema", () => {
  const validEvent = {
    eventHandle: "task_created",
    activityTypeId: "activity-type-id",
    sourceModuleHandle: "operational_task_execution",
    userId: "user-456",
    departmentId: "department-123",
    statusId: "status-id",
    eventTimestamp: "2026-01-01T10:00:00.000Z",
    sourceApp: "web_portal",
  };

  it("should accept valid event input", () => {
    const result = eventInputSchema.safeParse(validEvent);
    expect(result.success).toBe(true);
  });

  it("should reject event with missing eventHandle", () => {
    const result = eventInputSchema.safeParse({
      ...validEvent,
      eventHandle: "",
    });
    expect(result.success).toBe(false);
  });

  it("should reject event with missing activityTypeId", () => {
    const result = eventInputSchema.safeParse({
      ...validEvent,
      activityTypeId: undefined,
    });
    expect(result.success).toBe(false);
  });

  it("should reject event with missing sourceModuleHandle", () => {
    const result = eventInputSchema.safeParse({
      ...validEvent,
      sourceModuleHandle: "invalid-module",
    });
    expect(result.success).toBe(false);
  });
});
