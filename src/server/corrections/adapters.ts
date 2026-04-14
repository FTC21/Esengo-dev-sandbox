import type { Prisma } from "@/generated/prisma/client";

export interface EntityCorrectionAdapter {
  tenantField: string;
}

export const ENTITY_ADAPTERS: Record<string, EntityCorrectionAdapter> = {
  task: { tenantField: "organizationId" },
  incident: { tenantField: "organizationId" },
  lead: { tenantField: "organizationId" },
  opportunity: { tenantField: "organizationId" },
  user: { tenantField: "organizationId" },
  operationalEvent: { tenantField: "organizationId" },
  kpiTarget: { tenantField: "organizationId" },
};

export const UNCORRECTABLE_FIELDS = ["id", "organizationId", "createdAt", "updatedAt"] as const;

type CorrectionTx = Omit<
  Prisma.TransactionClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

/** Safe entity -> Prisma delegate resolution for corrections. */
export function getCorrectionDelegate(tx: CorrectionTx, entityType: string): CorrectionTx[keyof CorrectionTx] | null {
  const delegates: Record<string, CorrectionTx[keyof CorrectionTx]> = {
    task: tx.task,
    incident: tx.incident,
    lead: tx.lead,
    opportunity: tx.opportunity,
    user: tx.user,
    operationalEvent: tx.operationalEvent,
    kpiTarget: tx.kpiTarget,
  };

  return delegates[entityType] ?? null;
}
