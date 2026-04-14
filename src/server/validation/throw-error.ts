import { TRPCError } from "@trpc/server";
import type { ValidationResult } from "@/shared/types/validation";

/** Throw a structured validation error (§7.2.6). */
export function throwValidationError(failures: ValidationResult[]): never {
  throw new TRPCError({
    code: "BAD_REQUEST",
    message: "Validation echouee",
    cause: {
      type: "VALIDATION_ERROR" as const,
      errors: failures.map((result) => ({
        rule: result.ruleHandle,
        field: result.affectedField ?? null,
        messageFr: result.messageFr,
      })),
    },
  });
}
