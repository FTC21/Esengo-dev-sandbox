"use client";

import { useCallback } from "react";
import { useToast } from "@/components/feedback/toast";
import { retryQueue } from "@/lib/retry-queue";

interface UseQueuedMutationOptions {
  procedurePath: string;
  mutationFn: (input: Record<string, unknown>) => Promise<unknown>;
  onSuccess?: (data: unknown) => void;
  onQueued?: () => void;
}

/** Queue-aware mutation wrapper (§3.5.4). */
export function useQueuedMutation({
  procedurePath,
  mutationFn,
  onSuccess,
  onQueued,
}: UseQueuedMutationOptions) {
  const { showToast } = useToast();

  const submit = useCallback(
    async (input: unknown) => {
      if (retryQueue.isFull()) {
        showToast("error", "File d'attente saturée - veuillez synchroniser avant de continuer");
        return { success: false, queued: false };
      }

      const submissionToken = crypto.randomUUID();

      try {
        const enrichedInput = {
          ...(input as Record<string, unknown>),
          submissionToken,
        };
        const result = await mutationFn(enrichedInput);
        showToast("success", "Soumis avec succes");
        onSuccess?.(result);
        return { success: true, queued: false };
      } catch (error: unknown) {
        if (isNetworkError(error)) {
          const enqueued = retryQueue.enqueue(procedurePath, input, submissionToken);
          if (enqueued) {
            showToast("queued", "En attente de synchronisation");
            onQueued?.();
            return { success: false, queued: true };
          }
          showToast("error", "File d'attente saturée");
          return { success: false, queued: false };
        }

        const message =
          (error as { message?: string })?.message ?? "Erreur de soumission";
        showToast("error", message);
        return { success: false, queued: false };
      }
    },
    [procedurePath, mutationFn, onSuccess, onQueued, showToast],
  );

  return { submit };
}

function isNetworkError(error: unknown): boolean {
  const typedError = error as {
    cause?: { code?: string };
    message?: string;
    data?: { httpStatus?: number };
  };

  if (typedError?.cause?.code === "ECONNREFUSED") return true;
  if (typedError?.message?.toLowerCase().includes("fetch")) return true;
  if (typedError?.message?.toLowerCase().includes("network")) return true;
  if (!typedError?.data?.httpStatus) return true;
  return false;
}
