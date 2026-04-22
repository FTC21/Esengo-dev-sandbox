'use client';

import { AlertTriangle } from "lucide-react";

// =============================================================================
// BIS Platform - Manifest Version Banner (UXA §10.10)
// Authority: UXA v3.1 (A++ LOCKED)
// Prompt: UX-05 of 21
// =============================================================================

export interface ManifestVersionBannerProps {
  /** Whether to show the banner */
  visible: boolean;
}

/** §10.10 version check: When manifest version doesn't match
 *  the build-embedded expected version, show a warning banner.
 *
 *  "Configuration mise à jour — veuillez rafraîchir"
 *
 *  The form still renders with the embedded baseline (no crash).
 *  The banner prompts the agent to refresh for updated policies. */
export function ManifestVersionBanner({ visible }: ManifestVersionBannerProps) {
  if (!visible) return null;

  return (
    <div
      className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
      role="alert"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>Configuration mise à jour — veuillez rafraîchir la page.</span>
    </div>
  );
}
