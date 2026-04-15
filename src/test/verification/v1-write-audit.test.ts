import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestTenant, testPrisma } from "@/test/integration-setup";
import { appRouter } from "@/server/trpc/router";

vi.setConfig({ testTimeout: 5000 });

describe("V1: Write -> Audit (§3.2 -> §7.1)", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(async () => {
    tenant = await createTestTenant();
    caller = appRouter.createCaller(tenant.ctx as any);
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("Step 1-2: should persist event with Zod validation", async () => {
    const task = await testPrisma.task.create({
      data: {
        title: "V1 Task",
        organizationId: tenant.org.id,
        departmentId: tenant.department.id,
        createdByUserId: tenant.user.id,
        assignedUserId: tenant.user.id,
        priorityId: (await testPrisma.refPriority.findFirst({ where: { isActive: true }, select: { id: true } }))!.id,
        category: "operational",
        dueDate: new Date(Date.now() + 3600_000),
        status: "created",
      },
    });

    const event = await caller.capture.submitTaskStarted({
      entityId: task.id,
      eventTimestamp: new Date().toISOString(),
    });

    expect(event).toBeDefined();
  });

  it("Step 3: should generate audit entry for event write", async () => {
    const auditEntries = await testPrisma.$queryRaw<{ action: string }[]>`
      SELECT action
      FROM audit.audit_entry
      WHERE organization_id = ${tenant.org.id}
        AND performed_by_user_id = ${tenant.user.id}
        AND table_name IN ('operational_event', 'task')
      ORDER BY timestamp DESC
      LIMIT 1
    `;

    expect(auditEntries.length).toBeGreaterThan(0);
    expect(auditEntries[0]?.action).toBe("CREATE");
  });

  it("Step 5: should enforce audit append-only", async () => {
    await expect(
      testPrisma.$executeRaw`
        DELETE FROM audit.audit_entry
        WHERE organization_id = ${tenant.org.id}
      `,
    ).rejects.toThrow();
  });
});
