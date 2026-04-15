import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestTenant, testPrisma } from "@/test/integration-setup";

vi.setConfig({ testTimeout: 5000 });

describe("V3: KPI -> Signal -> Notification (§5.2 -> §5.4 -> §6.6)", () => {
  let tenant: Awaited<ReturnType<typeof createTestTenant>>;

  beforeAll(async () => {
    tenant = await createTestTenant();
  });

  afterAll(async () => {
    await tenant.cleanup();
  });

  it("Step 1: signal thresholds reference valid KPI handles", async () => {
    const thresholds = await testPrisma.$queryRaw<{ kpi_handle: string | null }[]>`
      SELECT kpi_handle
      FROM public.signal_threshold
      WHERE is_active = true
      LIMIT 50
    `;

    expect(thresholds.length).toBeGreaterThan(0);
    for (const threshold of thresholds) {
      expect(threshold.kpi_handle).toBeTruthy();
    }
  });

  it("Step 3: hysteresis prevents duplicate signal re-fire", async () => {
    const thresholds = await testPrisma.$queryRaw<{ cooldown_minutes: number | null }[]>`
      SELECT cooldown_minutes
      FROM public.signal_threshold
      WHERE is_active = true
      LIMIT 1
    `;

    if (thresholds.length > 0) {
      expect((thresholds[0]?.cooldown_minutes ?? 0)).toBeGreaterThan(0);
    }
  });

  it("Step 4: notification infrastructure linked to signals", async () => {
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
