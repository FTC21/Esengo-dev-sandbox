'use client';

import { useMemo } from "react";
import { resolveFieldPolicy } from "@/lib/manifest-utils";
import type { FieldPolicy, ResolvedFieldPolicy } from "@/shared/types/form-policy";

// =============================================================================
// BIS Platform - Field Policy Hook (UXA §10.10)
// Authority: UXA v3.1 (A++ LOCKED)
// Prompt: UX-05 of 21
// =============================================================================

/** Resolves a single field's policy for the current workflow stage.
 *
 *  Use this for individual field resolution when you don't need
 *  the full manifest context. Typically used inside field-level
 *  wrapper components.
 *
 *  Usage:
 *    const policy = useFieldPolicy(manifest.fields.clientId, currentStage);
 *    // policy.isBlocking, policy.visibilityRule, policy.trustState */
export function useFieldPolicy(
  field: FieldPolicy,
  currentStage?: string | null,
): ResolvedFieldPolicy {
  return useMemo(() => resolveFieldPolicy(field, currentStage), [field, currentStage]);
}
