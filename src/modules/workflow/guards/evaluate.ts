// src/modules/workflow/guards/evaluate.ts
//
// Evaluates guard conditions in declared order (logical AND).
// Authority: WB3 §4.1.4

import { TRPCError } from "@trpc/server";
import { GUARD_REGISTRY } from "./registry";
import type { GuardContext, GuardResult } from "./types";

/**
 * Evaluate all guards in declared order. Stops at first failure.
 * Unknown guard handles are configuration defects — fail-closed.
 */
export async function evaluateGuards(
  guardHandles: string[],
  context: GuardContext,
): Promise<GuardResult> {
  for (const handle of guardHandles) {
    const guard = GUARD_REGISTRY[handle];
    if (!guard) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: `Configuration de workflow invalide : garde "${handle}" introuvable.`,
      });
    }

    const result = await guard(context);
    if (!result.allowed) {
      return result;
    }
  }

  return { allowed: true };
}
