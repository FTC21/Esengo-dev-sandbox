import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestTenant, testPrisma } from "@/test/integration-setup";
import { assertNotSelfApproval } from "@/server/rbac/sod-record-level";

vi.setConfig({ testTimeout: 5000 });

describe("V7: Error -> Correction -> KPI (§7.4 -> §7.2 -> §5.2)", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;

  beforeAll(async () => {
    tenant = await createTestTenant();
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("Step 6a: SoD Rule #1 - no self-correction", () => {
    expect(() => assertNotSelfApproval("user-a", "user-a")).toThrow("Vous ne pouvez pas approuver");
  });

  it("Step 6b: SoD Rule #1 - different-user approval allowed", () => {
    expect(() => assertNotSelfApproval("user-a", "user-b")).not.toThrow();
  });

  it("Step 1: correction_request table exists with governance fields", async () => {
    const columns = await testPrisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'correction_request'
        AND column_name IN ('status', 'error_rule_handle', 'created_by_user_id', 'reviewed_by_user_id')
    `;

    expect(columns.length).toBe(4);
  });

  it("Step 4: data_corrected event handle exists in schema", async () => {
    const eventColumns = await testPrisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name LIKE '%event%'
        AND column_name = 'event_handle'
      LIMIT 1
    `;

    expect(eventColumns.length).toBeGreaterThan(0);
  });
});
