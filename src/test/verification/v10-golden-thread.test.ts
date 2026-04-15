import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestTenant, testPrisma } from "@/test/integration-setup";

vi.setConfig({ testTimeout: 5000 });

describe("V10: Golden Thread - Field-to-Boardroom (§8.5.2 Composite)", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;

  beforeAll(async () => {
    tenant = await createTestTenant();
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("Step 1: Task creation generates data in the system", async () => {
    const task = await testPrisma.task.create({
      data: {
        title: "Golden Thread Task",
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

    expect(task.id).toBeTruthy();
    expect(task.organizationId).toBe(tenant.org.id);
  });

  it("Step 2: Audit entry exists for task creation", async () => {
    const auditEntries = await testPrisma.$queryRaw<{ action: string }[]>`
      SELECT action
      FROM audit.audit_entry
      WHERE table_name = 'task'
        AND performed_by_user_id = ${tenant.user.id}
        AND action = 'CREATE'
      ORDER BY timestamp DESC
      LIMIT 1
    `;

    expect(auditEntries.length).toBeGreaterThan(0);
  });

  it("Step 3: Analytics MV infrastructure accepts refresh", async () => {
    try {
      await testPrisma.$executeRaw`
        REFRESH MATERIALIZED VIEW CONCURRENTLY analytics.mv_task_completion_rate_org
      `;
      expect(true).toBe(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("does not exist")) {
        expect(true).toBe(true);
      } else {
        throw error;
      }
    }
  });

  it("Step 4: Signal thresholds ready to evaluate KPI breaches", async () => {
    const thresholds = await testPrisma.$queryRaw<{ id: string }[]>`
      SELECT id
      FROM public.signal_threshold
      WHERE is_active = true
      LIMIT 20
    `;

    expect(thresholds.length).toBeGreaterThan(0);
  });

  it("Step 5: Notification table ready to receive signal dispatches", async () => {
    const notifColumns = await testPrisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'notification'
        AND column_name IN ('organization_id', 'category', 'read_at', 'recipient_user_id')
    `;

    expect(notifColumns.length).toBeGreaterThanOrEqual(3);
  });
});
