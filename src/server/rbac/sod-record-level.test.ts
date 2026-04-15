import { describe, expect, it } from "vitest";
import {
  assertNotSelfApproval,
  filterSelfAuditEntries,
} from "@/server/rbac/sod-record-level";

describe("§7.6 SoD Rule #1 - No Self-Approval", () => {
  it("should throw FORBIDDEN when approver is record creator", () => {
    expect(() => assertNotSelfApproval("user-a", "user-a")).toThrow(
      "Vous ne pouvez pas approuver",
    );
  });

  it("should NOT throw when approver is different user", () => {
    expect(() => assertNotSelfApproval("user-a", "user-b")).not.toThrow();
  });
});

describe("§7.6 SoD Rule #2 - No Self-Audit", () => {
  const entries = [
    { performedByUserId: "user-a", tableName: "task" },
    { performedByUserId: "user-b", tableName: "task" },
  ];

  it("should filter out self-performed entries", () => {
    const result = filterSelfAuditEntries(entries, "user-a", false);
    expect(result).toHaveLength(1);
    expect(result[0]?.performedByUserId).toBe("user-b");
  });

  it("should bypass filter for restricted logs users", () => {
    const result = filterSelfAuditEntries(entries, "user-a", true);
    expect(result).toHaveLength(2);
  });
});
