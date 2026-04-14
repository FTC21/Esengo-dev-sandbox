import type { ValidationContext } from "@/shared/types/validation";
import { validateMutation } from "./engine";
import {
  buildValidationFailedEvent,
  buildValidationPassedEvent,
} from "./events";
import { throwValidationError } from "./throw-error";

/** High-level validation integration for tRPC procedures. */
export async function validateAndProceed(
  context: ValidationContext,
): Promise<void> {
  const results = await validateMutation(context);
  const errors = results.filter((result) => result.severity === "error");

  if (errors.length > 0) {
    for (const failure of errors) {
      const event = buildValidationFailedEvent(
        failure,
        context.entityType,
        context.data,
        context.ctx,
      );
      console.log("[VALIDATION_FAILED]", JSON.stringify(event));
    }
    throwValidationError(errors);
  }

  const passedEvent = buildValidationPassedEvent(context.ctx);
  console.log("[VALIDATION_PASSED]", JSON.stringify(passedEvent));
}
