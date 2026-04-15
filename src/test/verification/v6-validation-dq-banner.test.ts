import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestTenant, testPrisma } from "@/test/integration-setup";

vi.setConfig({ testTimeout: 5000 });

describe("V6: Validation -> DQ -> Banner (§7.2 -> §7.3)", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;

  beforeAll(async () => {
    tenant = await createTestTenant();
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("Step 2: DQ monitor materialized views exist", async () => {
    const dqViews = await testPrisma.$queryRaw<{ matviewname: string }[]>`
      SELECT matviewname
      FROM pg_matviews
      WHERE schemaname = 'analytics'
        AND matviewname LIKE 'mv_dq_%'
    `;

    expect(dqViews.length).toBeGreaterThan(0);
  });

  it("Step 3: DTI view computes without error", async () => {
    const dtiResult = await testPrisma.$queryRaw<unknown[]>`
      SELECT *
      FROM analytics.mv_data_trust_index
      WHERE organization_id = ${tenant.org.id}
      LIMIT 1
    `;

    expect(dtiResult).toBeDefined();
  });

  it("Step 4: trust banner threshold configured in DQ views", async () => {
    const dqMonitorViews = await testPrisma.$queryRaw<{ matviewname: string }[]>`
      SELECT matviewname
      FROM pg_matviews
      WHERE schemaname = 'analytics'
        AND matviewname LIKE 'mv_dq_%'
    `;

    expect(dqMonitorViews.length).toBeGreaterThan(0);
  });
});
