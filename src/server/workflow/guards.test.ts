import { describe, expect, it } from "vitest";
import { findTransition } from "@/modules/workflow/engine";
import { evaluateGuards } from "@/modules/workflow/guards";
import type { GuardContext, WorkflowTransition } from "@/modules/workflow/guards/types";

describe("§4.2 Task Workflow Guards", () => {
  const transitions: WorkflowTransition[] = [
    {
      handle: "transition_start_task",
      fromState: "created",
      toState: "active",
      triggerEvent: "task_started",
      executionModality: "manual_transition",
      guardConditions: [],
      permissionRequirements: ["perm_create_operational_events"],
    },
    {
      handle: "transition_reopen_task",
      fromState: "completed",
      toState: "reopened",
      triggerEvent: "task_reopened",
      executionModality: "manual_transition",
      guardConditions: ["require_reopen_permission"],
      permissionRequirements: [],
    },
  ];

  const baseGuardContext: GuardContext = {
    entity: {},
    event: {},
    ctx: {
      prisma: {} as never,
      supabase: {} as never,
      user: { id: "test-user" } as never,
      userId: "test-user",
      organizationId: "test-org",
      role: "role_agent",
      permissions: ["perm_create_operational_events"],
    },
  };

  it("should allow created -> started transition lookup", () => {
    const transition = findTransition(transitions, "task_started", "created");
    expect(transition).toBeDefined();
    expect(transition?.toState).toBe("active");
  });

  it("should reject completed -> created (no such transition)", () => {
    const transition = findTransition(transitions, "task_created", "completed");
    expect(transition).toBeNull();
  });

  it("should require perm_reopen_closed_records for reopen", async () => {
    const denied = await evaluateGuards(["require_reopen_permission"], {
      ...baseGuardContext,
      ctx: { ...baseGuardContext.ctx, permissions: [] },
    });
    expect(denied.allowed).toBe(false);

    const allowed = await evaluateGuards(["require_reopen_permission"], {
      ...baseGuardContext,
      ctx: {
        ...baseGuardContext.ctx,
        permissions: ["perm_reopen_closed_records"],
      },
    });
    expect(allowed.allowed).toBe(true);
  });
});
