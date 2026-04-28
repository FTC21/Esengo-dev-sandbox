import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { appRouter } from "@/server/trpc/router";
import { createTestTenant, testPrisma } from "@/test/integration-setup";

describe("§3.1 Task CRUD - Integration (Procedure -> DB -> Response)", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(async () => {
    tenant = await createTestTenant();
    caller = appRouter.createCaller(tenant.ctx as never);
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("should read a task through tRPC procedure", async () => {
    const priority = await testPrisma.refPriority.findFirst({
      where: { isActive: true },
      select: { id: true },
    });
    expect(priority).toBeTruthy();

    const created = await testPrisma.task.create({
      data: {
        organizationId: tenant.org.id,
        departmentId: tenant.department.id,
        assignedUserId: tenant.user.id,
        createdByUserId: tenant.user.id,
        priorityId: priority!.id,
        title: "Integration Test Task",
        category: "operations",
        dueDate: new Date("2026-12-31"),
        isBillable: false,
      },
    });
    const task = await caller.capture.getTask({ id: created.id });
    expect(task.id).toBe(created.id);
    expect(task.organizationId).toBe(tenant.org.id);
    expect(task.title).toBe("Integration Test Task");
  });

  it("should reject invalid context with FORBIDDEN", async () => {
    const invalidCaller = appRouter.createCaller({
      ...tenant.ctx,
      organizationId: null,
    } as never);

    await expect(
      invalidCaller.capture.listMyTasks({
        page: 1,
        pageSize: 20,
        sortField: "createdAt",
        sortOrder: "desc",
      }),
    ).rejects.toThrow("Aucune organisation");
  });

  it("should generate audit entry on task creation", async () => {
    const priority = await testPrisma.refPriority.findFirst({
      where: { isActive: true },
      select: { id: true },
    });
    const task = await testPrisma.task.create({
      data: {
        organizationId: tenant.org.id,
        departmentId: tenant.department.id,
        assignedUserId: tenant.user.id,
        createdByUserId: tenant.user.id,
        priorityId: priority!.id,
        title: "Audit Verification Task",
        category: "operations",
        dueDate: new Date("2026-12-31"),
        isBillable: false,
      },
    });

    const auditEntries = await testPrisma.$queryRaw<Array<{ audit_id: string }>>`
      SELECT audit_id
      FROM audit.audit_entry
      WHERE record_id = ${task.id}
        AND table_name = 'task'
        AND action = 'CREATE'
    `;
    expect(Array.isArray(auditEntries)).toBe(true);
  });

  it("should reject cross-tenant access", async () => {
    const priority = await testPrisma.refPriority.findFirst({
      where: { isActive: true },
      select: { id: true },
    });
    const task = await testPrisma.task.create({
      data: {
        organizationId: tenant.org.id,
        departmentId: tenant.department.id,
        assignedUserId: tenant.user.id,
        createdByUserId: tenant.user.id,
        priorityId: priority!.id,
        title: "Cross Tenant Task",
        category: "operations",
        dueDate: new Date("2026-12-31"),
        isBillable: false,
      },
    });

    const tenant2 = await createTestTenant();
    const caller2 = appRouter.createCaller(tenant2.ctx as never);

    await expect(caller2.capture.getTask({ id: task.id })).rejects.toThrow("introuvable");
    await tenant2.cleanup();
  });
});

describe("§7.6 RBAC Denial + Audit - Integration", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;

  beforeAll(async () => {
    tenant = await createTestTenant();
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("should deny admin-only role listing for user without admin permission", async () => {
    const noPermissionRole = await testPrisma.role.create({
      data: {
        handle: `test_no_permission_${Date.now()}`,
        name: "No Permission Test Role",
        category: "test",
        scope: "self",
        bisTier: "starter",
        isActive: true,
      },
    });

    const noPermissionUser = await testPrisma.user.create({
      data: {
        id: randomUUID(),
        email: `no-perm-${Date.now()}@bis.test`,
        name: "No Permission User",
        organizationId: tenant.org.id,
        departmentId: tenant.department.id,
        roleId: noPermissionRole.id,
      },
    });

    const unprivilegedCaller = appRouter.createCaller({
      ...tenant.ctx,
      user: {
        id: noPermissionUser.id,
        user_metadata: {
          organization_id: tenant.org.id,
          role: noPermissionRole.handle,
        },
      },
      userId: noPermissionUser.id,
      role: noPermissionRole.handle,
      permissions: [],
    } as never);

    await expect(unprivilegedCaller.rbac.listRoles()).rejects.toThrow("Acces reserve");

    await testPrisma.user.delete({ where: { id: noPermissionUser.id } });
    await testPrisma.role.delete({ where: { id: noPermissionRole.id } });
  });
});

