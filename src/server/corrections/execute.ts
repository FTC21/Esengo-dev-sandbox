import { TRPCError } from "@trpc/server";
import type { FieldCorrection } from "@/shared/types/correction";
import { ENTITY_ADAPTERS, UNCORRECTABLE_FIELDS, getCorrectionDelegate } from "@/server/corrections/adapters";
import { applySession } from "@/lib/prisma-rls";
import { validateMutation } from "@/server/validation/engine";

interface CorrectionContext {
  userId: string;
  organizationId: string;
}

/** Execute an approved correction atomically (§7.4.4). */
export async function executeCorrection(
  prisma: { $transaction: (callback: (tx: any) => Promise<void>) => Promise<void> },
  requestId: string,
  ctx: CorrectionContext,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await applySession(tx, ctx.userId, ctx.organizationId);
    const request = await tx.correctionRequest.findFirstOrThrow({
      where: { id: requestId, organizationId: ctx.organizationId, isActive: true },
    });

    if (request.status !== "approved") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "La correction doit etre approuvee avant execution.",
      });
    }

    const adapter = ENTITY_ADAPTERS[request.entityType];
    if (!adapter) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Le type '${request.entityType}' n'est pas eligible a la correction.`,
      });
    }

    const delegate = getCorrectionDelegate(tx, request.entityType);
    if (!delegate) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Le type '${request.entityType}' n'est pas eligible a la correction.`,
      });
    }

    const existing = await (delegate as any).findFirst({
      where: {
        id: request.recordId,
        [adapter.tenantField]: ctx.organizationId,
      },
    });

    if (!existing) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Enregistrement introuvable ou inaccessible.",
      });
    }

    if (new Date(existing.updatedAt).getTime() > new Date(request.flaggedAt).getTime()) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "L'enregistrement a ete modifie depuis le signalement. Veuillez re-verifier.",
      });
    }

    const corrections = request.corrections as unknown as FieldCorrection[];
    if (!Array.isArray(corrections) || corrections.length === 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Aucune correction proposee.",
      });
    }

    for (const correction of corrections) {
      if (UNCORRECTABLE_FIELDS.includes(correction.fieldName as (typeof UNCORRECTABLE_FIELDS)[number])) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Le champ '${correction.fieldName}' ne peut pas etre corrige.`,
        });
      }
    }

    const updateData: Record<string, unknown> = {};
    for (const correction of corrections) {
      updateData[correction.fieldName] = correction.correctedValue;
    }

    await (delegate as any).update({
      where: { id: request.recordId },
      data: updateData,
    });

    const correctedRecord = { ...existing, ...updateData };
    const results = await validateMutation({
      entityType: request.entityType,
      action: "update",
      data: correctedRecord as Record<string, unknown>,
      existing: existing as Record<string, unknown>,
      ctx: { userId: ctx.userId, organizationId: ctx.organizationId },
    });

    const failures = results.filter((result) => result.severity === "error");
    if (failures.length > 0) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "La correction a echoue a la revalidation. Annulation.",
        cause: { type: "REVALIDATION_FAILURE", errors: failures },
      });
    }

    for (const correction of corrections) {
      console.log(
        "[DATA_CORRECTED]",
        JSON.stringify({
          eventHandle: "data_corrected",
          eventDate: new Date().toISOString(),
          organizationId: ctx.organizationId,
          createdByUserId: ctx.userId,
          payload: {
            correctedField: correction.fieldName,
            previousValue: String(correction.previousValue ?? ""),
            correctedValue: String(correction.correctedValue ?? ""),
            correctionRequestId: request.id,
            errorRuleHandle: request.errorRuleHandle,
            approvedByUserId: request.reviewedByUserId,
            reasonFr: correction.reasonFr,
          },
        }),
      );
    }

    await tx.correctionRequest.update({
      where: { id: request.id },
      data: { status: "verified", correctedAt: new Date() },
    });
  });
}
