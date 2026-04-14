"use client";

import { useState } from "react";
import { api } from "@/lib/trpc";

interface ErrorReportButtonProps {
  entityType: "task" | "incident" | "lead" | "opportunity" | "user" | "operationalEvent" | "kpiTarget";
  recordId: string;
}

/** Allows agents to report a data issue for L3+ correction review. */
export function ErrorReportButton({ entityType, recordId }: ErrorReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");

  const utils = api.useUtils();
  const reportErrorMutation = api.corrections.reportError.useMutation({
    onSuccess: async () => {
      await utils.corrections.list.invalidate();
      setDescription("");
      setOpen(false);
    },
  });

  const handleSubmit = async () => {
    const trimmed = description.trim();
    if (!trimmed) {
      return;
    }

    await reportErrorMutation.mutateAsync({
      entityType,
      recordId,
      reportDescription: trimmed,
    });
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs text-red-600 hover:text-red-800">
        Signaler une erreur
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3">
      <h4 className="mb-2 text-sm font-medium text-red-800">Signaler une erreur</h4>
      <textarea
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        placeholder="Decrivez l'erreur constatee..."
        maxLength={500}
        rows={3}
        className="w-full rounded border border-gray-300 px-3 py-2 text-sm"
      />
      <div className="mt-2 flex gap-2">
        <button
          onClick={handleSubmit}
          disabled={reportErrorMutation.isPending || description.trim().length === 0}
          className="rounded bg-red-600 px-3 py-1 text-xs text-white disabled:opacity-50"
        >
          {reportErrorMutation.isPending ? "Envoi..." : "Envoyer"}
        </button>
        <button
          onClick={() => {
            setOpen(false);
            setDescription("");
          }}
          disabled={reportErrorMutation.isPending}
          className="rounded bg-gray-200 px-3 py-1 text-xs text-gray-700"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
