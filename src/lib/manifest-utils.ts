// =============================================================================
// BIS Platform - Manifest Utilities (UXA §10.10)
// Authority: UXA v3.1 (A++ LOCKED)
// Prompt: UX-05 of 21
// =============================================================================

import type {
  FieldPolicy,
  FieldStageOverride,
  FormPolicyManifest,
  ResolvedFieldPolicy,
} from "@/shared/types/form-policy";

/** Resolve a field's policy for the current workflow stage.
 *
 *  §10.10 resolution rule: If stageOverrides[currentStage] exists,
 *  the override values merge with the base profile. Override properties
 *  take precedence; unoverridden properties keep their base values.
 *
 *  If currentStage is null/undefined (e.g., new entity, no workflow
 *  yet), the base profile is used as-is. */
export function resolveFieldPolicy(
  field: FieldPolicy,
  currentStage?: string | null,
): ResolvedFieldPolicy {
  const override: FieldStageOverride =
    currentStage && field.stageOverrides?.[currentStage]
      ? field.stageOverrides[currentStage]
      : {};

  const resolved = {
    handle: field.handle,
    label: field.label,
    placeholder: field.placeholder,
    helpText: field.helpText,
    controlType: field.controlType,
    validationProfile: override.validationProfile ?? field.validationProfile,
    defaultStrategy: field.defaultStrategy,
    blockingMode: override.blockingMode ?? field.blockingMode,
    visibilityRule: override.visibilityRule ?? field.visibilityRule,
    trustState: override.trustState ?? field.trustState,
  };

  return {
    ...resolved,
    isVisible: resolved.visibilityRule !== "hidden",
    isBlocking: resolved.blockingMode === "blocking",
  };
}

/** Resolve ALL fields in a manifest for the current stage.
 *  Returns a Map for O(1) field lookup. */
export function resolveManifest(
  manifest: FormPolicyManifest,
  currentStage?: string | null,
): Map<string, ResolvedFieldPolicy> {
  const resolved = new Map<string, ResolvedFieldPolicy>();

  for (const [handle, field] of Object.entries(manifest.fields)) {
    resolved.set(handle, resolveFieldPolicy(field, currentStage));
  }

  return resolved;
}

/** Verify manifest hash matches expected value (audit check).
 *  Uses Web Crypto API for SHA-256.
 *  Hash is computed from surfaceId + fields ONLY (not generatedAt
 *  or manifestVersion) to ensure stability across rebuilds.
 *  NOTE: crypto.subtle requires browser/secure context. */
export async function verifyManifestHash(
  manifest: FormPolicyManifest,
): Promise<boolean> {
  const hashContent = {
    surfaceId: manifest.surfaceId,
    fields: manifest.fields,
  };
  const content = JSON.stringify(hashContent);
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  return hashHex === manifest.manifestHash;
}

/** Compute the hash for a manifest (use when authoring manifests).
 *  Outputs the hex string to paste into manifestHash field. */
export async function computeManifestHash(
  manifest: FormPolicyManifest,
): Promise<string> {
  const hashContent = {
    surfaceId: manifest.surfaceId,
    fields: manifest.fields,
  };
  const content = JSON.stringify(hashContent);
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
