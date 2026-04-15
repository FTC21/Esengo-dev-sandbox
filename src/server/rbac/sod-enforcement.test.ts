import { describe, expect, it } from "vitest";
import { checkSoDViolations } from "@/server/rbac/sod-enforcement";

describe("§7.6 SoD Tier B - Structural Rules", () => {
  it("should detect override + administration violation (Rule #3)", () => {
    const violations = checkSoDViolations(
      ["perm_override_validation_rule"],
      ["perm_manage_permissions"],
    );
    expect(violations).toHaveLength(1);
    expect(violations[0]?.ruleId).toBe(3);
  });

  it("should detect correction + restricted audit violation (Rule #4)", () => {
    const violations = checkSoDViolations(
      ["perm_correct_erroneous_records"],
      ["perm_view_restricted_logs"],
    );
    expect(violations).toHaveLength(1);
    expect(violations[0]?.ruleId).toBe(4);
  });

  it("should NOT flag correction + regular audit (Manager scenario)", () => {
    const violations = checkSoDViolations(
      ["perm_correct_erroneous_records"],
      ["perm_view_audit_records"],
    );
    expect(violations).toHaveLength(0);
  });

  it("should detect integration + administration violation (Rule #5)", () => {
    const violations = checkSoDViolations(
      ["perm_use_api_integration"],
      ["perm_manage_permissions"],
    );
    expect(violations).toHaveLength(1);
    expect(violations[0]?.ruleId).toBe(5);
  });

  it("should allow execution + approval (Tier A - not checked here)", () => {
    const violations = checkSoDViolations(
      ["perm_create_operational_events"],
      ["perm_approve_workflow_action"],
    );
    expect(violations).toHaveLength(0);
  });
});
