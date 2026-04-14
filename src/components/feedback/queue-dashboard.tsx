"use client";

import { useCallback, useEffect, useState } from "react";
import { SyncStatusBadge } from "@/components/feedback/sync-status-badge";
import { flushQueue } from "@/lib/queue-flush";
import { callQueuedProcedure } from "@/lib/queue-procedure-resolver";
import { retryQueue, type QueuedMutation } from "@/lib/retry-queue";

/** Queue management dashboard for the Profile tab (§3.5.6). */
export function QueueDashboard() {
  const [entries, setEntries] = useState<QueuedMutation[]>([]);

  const refresh = useCallback(() => {
    setEntries(retryQueue.getAll());
  }, []);

  useEffect(() => {
    refresh();
    return retryQueue.subscribe(refresh);
  }, [refresh]);

  const pendingCount = entries.filter((entry) => entry.status !== "failed").length;
  const failedCount = entries.filter((entry) => entry.status === "failed").length;

  const handleRetry = async (id: string) => {
    retryQueue.retryEntry(id);
    refresh();
    try {
      await flushQueue(callQueuedProcedure);
    } catch {
      // Flush retries automatically when connectivity is restored.
    }
    refresh();
  };

  const handleDiscard = (id: string, procedurePath: string) => {
    const confirmed = window.confirm(
      `Supprimer définitivement cette soumission ?\n\nProcédure : ${procedurePath}\n\nCette action est irréversible.`,
    );
    if (confirmed) {
      retryQueue.remove(id);
      refresh();
    }
  };

  const handleClearAllFailed = () => {
    const confirmed = window.confirm(
      `Supprimer les ${failedCount} élément(s) en échec ?\n\nCette action est irréversible.`,
    );
    if (confirmed) {
      retryQueue.clearFailed();
      refresh();
    }
  };

  if (entries.length === 0) {
    return (
      <div className="py-4">
        <h3 className="mb-2 text-sm font-medium text-gray-700">File de synchronisation</h3>
        <p className="text-sm text-gray-400">Aucun élément en attente</p>
      </div>
    );
  }

  return (
    <div className="py-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700">
          File de synchronisation
          {pendingCount > 0 && (
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">
              {pendingCount} en attente
            </span>
          )}
        </h3>
        {failedCount > 0 && (
          <button
            onClick={handleClearAllFailed}
            className="text-xs text-red-600 hover:text-red-800"
          >
            Supprimer les échecs ({failedCount})
          </button>
        )}
      </div>

      <div className="space-y-2">
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-gray-800">{entry.procedurePath}</p>
              <p className="text-xs text-gray-400">
                {new Date(entry.firstAttemptAt).toLocaleTimeString("fr-CI", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {entry.attemptCount > 0 && ` · ${entry.attemptCount} tentative(s)`}
              </p>
              {(entry.errorMessage ?? entry.lastError) && (
                <p className="mt-0.5 text-xs text-red-500">
                  {entry.errorMessage ?? entry.lastError}
                </p>
              )}
            </div>
            <div className="ml-2 flex items-center gap-1">
              <SyncStatusBadge status={entry.status} />
              {entry.status === "failed" && (
                <>
                  <button
                    onClick={() => handleRetry(entry.id)}
                    className="flex min-h-[48px] min-w-[48px] items-center justify-center text-xs text-blue-600 hover:text-blue-800"
                    title="Réessayer"
                  >
                    🔄
                  </button>
                  <button
                    onClick={() => handleDiscard(entry.id, entry.procedurePath)}
                    className="flex min-h-[48px] min-w-[48px] items-center justify-center text-xs text-gray-400 hover:text-red-600"
                    title="Supprimer"
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
