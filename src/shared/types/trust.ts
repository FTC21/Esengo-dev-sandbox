/**
 * UX-03 — Field trust + offline sync vocabulary (UXA v3.1 Part 8).
 * Consumers (UX-08+) attach metadata; no backend coupling.
 */

export type FieldTrustState =
  | "user_filled"
  | "system_auto"
  | "system_locked"
  | "verified"
  | "inherited";

export type SyncState =
  | "success"
  | "pending"
  | "retrying"
  | "failed"
  | "draft";

export interface FieldTrustMeta {
  state: FieldTrustState;
  sourceLabel?: string;
  readonly isEditable: boolean;
}

export function isTrustEditable(state: FieldTrustState): boolean {
  return (
    state === "user_filled" ||
    state === "system_auto" ||
    state === "verified"
  );
}
