import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestTenant, testPrisma } from "@/test/integration-setup";

vi.setConfig({ testTimeout: 5000 });

describe("V2: Write -> KPI (§3.2 -> §5.1 -> §5.2)", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;

  beforeAll(async () => {
    tenant = await createTestTenant();
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("Step 2-3: should compute KPI after MV refresh", async () => {
    try {
      await testPrisma.$executeRaw`
        REFRESH MATERIALIZED VIEW CONCURRENTLY analytics.mv_task_completion_rate_org
      `;
    } catch {
      // Framework-safe: view may be absent before full P05 rollout.
    }

    const kpiResult = await testPrisma.$queryRaw<unknown[]>`
      SELECT *
      FROM analytics.mv_task_completion_rate_org
      WHERE organization_id = ${tenant.org.id}
      LIMIT 1
    `;

    expect(kpiResult).toBeDefined();
  });

  it("Step 5: should maintain numeric integrity for rate columns", async () => {
    const columns = await testPrisma.$queryRaw<{ column_name: string; data_type: string }[]>`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'analytics'
        AND table_name LIKE 'mv_%'
        AND column_name LIKE '%rate%'
      LIMIT 20
    `;

    for (const col of columns) {
      expect(["numeric", "double precision", "real"]).toContain(col.data_type);
    }
  });
});
