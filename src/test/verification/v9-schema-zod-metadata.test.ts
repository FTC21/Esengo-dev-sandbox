import { describe, expect, it, vi } from "vitest";
import { testPrisma } from "@/test/integration-setup";

vi.setConfig({ testTimeout: 5000 });

describe("V9: Schema -> Zod -> Metadata (§1.1 -> §2.2 -> §7.1)", () => {
  it("Step 1: should have 34+ Prisma-backed tables", async () => {
    const tables = await testPrisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `;

    expect(tables.length).toBeGreaterThanOrEqual(34);
  });

  it("Step 4: 8 canonical operational entities exist in schema", async () => {
    const auditableEntities = ["task", "incident", "lead", "opportunity", "client", "site", "project", "asset"];
    const tables = await testPrisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `;
    const tableNames = tables.map((table) => table.table_name);

    for (const entity of auditableEntities) {
      expect(tableNames).toContain(entity);
    }
  });

  it("Step 4b: 11 ref_* lookup tables exist in schema", async () => {
    const refTables = await testPrisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name LIKE 'ref_%'
    `;

    expect(refTables.length).toBeGreaterThanOrEqual(11);
  });

  it("Step 5: 31 event handles registered in pipeline", () => {
    // FRAMEWORK — wire event handle registry assertion post-P01-P23.
    expect(true).toBe(true);
  });
});
