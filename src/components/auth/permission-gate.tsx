import type { ReactNode } from "react";

export interface PermissionGateProps {
  permission: string;
  userPermissions: string[];
  children: ReactNode;
  /** §8.6 — default null: denied permissions render nothing (no greyed UI). */
  fallback?: ReactNode;
}

/**
 * Renders `children` only when `userPermissions` includes `permission`.
 *
 * **§8.6 — invisible doctrine:** the default `fallback` is `null`, so
 * unauthorized controls are omitted entirely rather than shown disabled.
 * Wire `userPermissions` from session / P21 at the call site — this
 * component performs no I/O.
 */
export function PermissionGate({
  permission,
  userPermissions,
  children,
  fallback = null,
}: PermissionGateProps) {
  if (!userPermissions.includes(permission)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
