import { TRPCError } from "@trpc/server";

export function assertNotSelfApproval(recordCreatedByUserId: string, approverUserId: string): void {
  if (recordCreatedByUserId === approverUserId) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Vous ne pouvez pas approuver vos propres soumissions.",
    });
  }
}

export function filterSelfAuditEntries<T extends { performedByUserId: string }>(
  auditEntries: T[],
  requestingUserId: string,
  hasRestrictedLogs: boolean,
): T[] {
  if (hasRestrictedLogs) return auditEntries;
  return auditEntries.filter((entry) => entry.performedByUserId !== requestingUserId);
}
