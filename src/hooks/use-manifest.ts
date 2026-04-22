'use client';

import { useEffect, useMemo, useState } from "react";
import { resolveManifest } from "@/lib/manifest-utils";
import type {
  FormPolicyManifest,
  ResolvedFieldPolicy,
} from "@/shared/types/form-policy";

// =============================================================================
// BIS Platform - Manifest Hook (UXA §10.10)
// Authority: UXA v3.1 (A++ LOCKED)
// Prompt: UX-05 of 21
// =============================================================================

/** Expected manifest versions per surface.
 *  On mismatch, a warning banner is shown.
 *  ⚠️ IMPORTANT: When surface prompts (UX-08+) create new manifests,
 *  they MUST add an entry here with the initial version. */
const EXPECTED_VERSIONS: Record<string, string> = {
  form_lead_capture: "1.0.0",
};

export interface UseManifestResult {
  /** Resolved field policies for current stage */
  fields: Map<string, ResolvedFieldPolicy>;
  /** Whether a version mismatch was detected */
  versionMismatch: boolean;
  /** Get a single field's resolved policy */
  getField: (handle: string) => ResolvedFieldPolicy | undefined;
  /** Whether the manifest loaded successfully */
  isReady: boolean;
}

/** Loads a Form Policy Manifest and resolves all fields for the
 *  current workflow stage.
 *
 *  Usage:
 *    const { fields, getField, versionMismatch } =
 *      useManifest(leadCaptureManifest, currentStage);
 *
 *  §10.10 version check: if the manifest version doesn't match
 *  EXPECTED_VERSIONS[surfaceId], versionMismatch is set to true.
 *  The consuming component should show a warning banner. */
export function useManifest(
  manifest: FormPolicyManifest,
  currentStage?: string | null,
): UseManifestResult {
  const [versionMismatch, setVersionMismatch] = useState(false);

  // Check version - deterministic: always sets true OR false
  useEffect(() => {
    const expected = EXPECTED_VERSIONS[manifest.surfaceId];
    setVersionMismatch(Boolean(expected && expected !== manifest.manifestVersion));
  }, [manifest.surfaceId, manifest.manifestVersion]);

  // Resolve all fields for current stage (memoized)
  const fields = useMemo(
    () => resolveManifest(manifest, currentStage),
    [manifest, currentStage],
  );

  // O(1) field lookup helper
  const getField = useMemo(() => (handle: string) => fields.get(handle), [fields]);

  return {
    fields,
    versionMismatch,
    getField,
    isReady: true,
  };
}
