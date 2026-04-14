"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/trpc";

interface CorrectionDetailModalProps {
  requestId: string;
  onClose: () => void;
  onComplete: () => void;
}

export function CorrectionDetailModal({ requestId, onClose, onComplete }: CorrectionDetailModalProps) {
  const [fieldName, setFieldName] = useState("");
  const [correctedValue, setCorrectedValue] = useState("");
  const [reasonFr, setReasonFr] = useState("");
  const [errorRule, setErrorRule] = useState("");

  const utils = api.useUtils();
  const { data: rules } = api.corrections.getErrorRules.useQuery();
  const approveMutation = api.corrections.approve.useMutation({
    onSuccess: async () => {
      await utils.corrections.list.invalidate();
      await utils.corrections.stats.invalidate();
      onComplete();
    },
  });
  const rejectMutation = api.corrections.reject.useMutation({
    onSuccess: async () => {
      await utils.corrections.list.invalidate();
      await utils.corrections.stats.invalidate();
      onComplete();
    },
  });

  const isSubmitting = approveMutation.isPending || rejectMutation.isPending;

  const canApprove = useMemo(() => {
    return fieldName.trim().length > 0 && correctedValue.trim().length > 0 && reasonFr.trim().length > 0;
  }, [fieldName, correctedValue, reasonFr]);

  const handleApprove = async () => {
    if (!canApprove) {
      return;
    }

    await approveMutation.mutateAsync({
      requestId,
      corrections: [
        {
          fieldName: fieldName.trim(),
          previousValue: null,
          correctedValue: correctedValue.trim(),
          reasonFr: reasonFr.trim(),
        },
      ],
      ...(errorRule ? { errorRuleHandle: errorRule } : {}),
    });
  };

  const handleReject = async () => {
    if (!reasonFr.trim()) {
      return;
    }

    await rejectMutation.mutateAsync({
      requestId,
      rejectionReason: reasonFr.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6">
        <h3 className="mb-4 text-lg font-semibold text-gray-900">Detail de la correction</h3>

        <div className="mb-3">
          <label className="mb-1 block text-xs text-gray-500">Classification T33</label>
          <select
            value={errorRule}
            onChange={(event) => setErrorRule(event.target.value)}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">Selectionner une regle...</option>
            {(rules ?? []).map((rule) => (
              <option key={rule.handle} value={rule.handle}>
                {rule.labelFr}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-3">
          <label className="mb-1 block text-xs text-gray-500">Champ a corriger</label>
          <input
            value={fieldName}
            onChange={(event) => setFieldName(event.target.value)}
            placeholder="ex: assignedUserId"
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="mb-3">
          <label className="mb-1 block text-xs text-gray-500">Valeur corrigee</label>
          <input
            value={correctedValue}
            onChange={(event) => setCorrectedValue(event.target.value)}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="mb-4">
          <label className="mb-1 block text-xs text-gray-500">Justification (obligatoire)</label>
          <textarea
            value={reasonFr}
            onChange={(event) => setReasonFr(event.target.value)}
            placeholder="Raison de la correction..."
            rows={3}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleApprove}
            disabled={isSubmitting || !canApprove}
            className="rounded bg-green-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Approuver et corriger
          </button>
          <button
            onClick={handleReject}
            disabled={isSubmitting || !reasonFr.trim()}
            className="rounded bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            Rejeter
          </button>
          <button onClick={onClose} disabled={isSubmitting} className="rounded bg-gray-200 px-4 py-2 text-sm text-gray-700">
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
