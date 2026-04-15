import type { SoDRule, SoDViolation } from "@/shared/types/rbac";
import { PERMISSION_CATEGORIES } from "@/shared/constants/permissions";

export const SOD_RULES: SoDRule[] = [
  {
    id: 1,
    tier: "A",
    forbiddenPair: ["execution", "approval"],
    descriptionFr: "(Applique au niveau enregistrement - pas de self-approbation)",
  },
  {
    id: 2,
    tier: "A",
    forbiddenPair: ["execution", "audit"],
    descriptionFr: "(Applique au niveau enregistrement - pas de self-audit)",
  },
  {
    id: 3,
    tier: "B",
    forbiddenPair: ["override", "administration"],
    descriptionFr: "Un utilisateur ne peut pas contourner les regles et gerer les permissions.",
  },
  {
    id: 4,
    tier: "B",
    forbiddenPair: ["correction", "audit_restricted"],
    descriptionFr: "Un utilisateur ne peut pas corriger des donnees et acceder aux journaux restreints.",
  },
  {
    id: 5,
    tier: "B",
    forbiddenPair: ["integration", "administration"],
    descriptionFr: "Un agent API ne peut pas detenir des permissions administratives humaines.",
  },
];

export function checkSoDViolations(
  currentPermissionHandles: string[],
  newRolePermissionHandles: string[],
): SoDViolation[] {
  const allHandles = [...currentPermissionHandles, ...newRolePermissionHandles];
  const categories = new Set(allHandles.map((handle) => PERMISSION_CATEGORIES[handle]).filter(Boolean));
  const violations: SoDViolation[] = [];

  for (const rule of SOD_RULES.filter((entry) => entry.tier === "B")) {
    const [categoryA, categoryB] = rule.forbiddenPair;
    if (categories.has(categoryA) && categories.has(categoryB)) {
      violations.push({
        ruleId: rule.id,
        descriptionFr: rule.descriptionFr,
        conflictingCategories: [categoryA, categoryB],
      });
    }
  }

  return violations;
}
