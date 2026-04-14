import type {
  ValidationContext,
  ValidationResult,
} from "@/shared/types/validation";
import { VALIDATION_RULES } from "./rules";

/** Execute all applicable validation rules for a mutation (§7.2.4). */
export async function validateMutation(
  context: ValidationContext,
): Promise<ValidationResult[]> {
  const applicable = VALIDATION_RULES.filter((rule) =>
    rule.appliesTo.includes(context.entityType),
  );
  const results: ValidationResult[] = [];

  for (const rule of applicable) {
    try {
      const result = await rule.validate(context);
      if (!result.valid) {
        results.push(result);
      }
    } catch (error) {
      console.error(`[VALIDATION] Rule ${rule.handle} threw:`, error);
    }
  }

  return results;
}
