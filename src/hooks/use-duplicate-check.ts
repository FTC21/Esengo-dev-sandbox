"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/components/feedback/toast";
import { api } from "@/lib/trpc";

export interface DuplicateMatch {
  id: string;
  createdAt: Date | string;
  data: Record<string, unknown>;
}

export interface DuplicateCheckResult {
  found: boolean;
  duplicates: DuplicateMatch[];
}

export function useDuplicateCheck(entityType: "client" | "lead" | "site") {
  const utils = api.useUtils();
  const { showToast } = useToast();

  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<DuplicateCheckResult | null>(null);
  const [showWarning, setShowWarning] = useState(false);

  const dismissWarning = useCallback(() => {
    setShowWarning(false);
  }, []);

  const resetCheck = useCallback(() => {
    setResult(null);
    setShowWarning(false);
    setIsChecking(false);
  }, []);

  const checkForDuplicates = useCallback(
    async (values: Record<string, string | undefined>) => {
      setIsChecking(true);
      let timeoutId: ReturnType<typeof setTimeout> | undefined;

      try {
        const timeoutPromise = new Promise<DuplicateMatch[]>((resolve) => {
          timeoutId = setTimeout(() => resolve([]), 3000);
        });

        const checkPromise = utils.duplicateCheck.checkDuplicates.fetch({
          entityType,
          values,
        });

        const duplicates = await Promise.race([checkPromise, timeoutPromise]);

        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        const nextResult: DuplicateCheckResult = {
          found: duplicates.length > 0,
          duplicates,
        };

        setResult(nextResult);
        setShowWarning(nextResult.found);

        return nextResult.found;
      } catch {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        showToast("queued", "Vérification des doublons indisponible — création poursuivie");
        return false;
      } finally {
        setIsChecking(false);
      }
    },
    [entityType, showToast, utils.duplicateCheck.checkDuplicates],
  );

  return {
    checkForDuplicates,
    isChecking,
    result,
    showWarning,
    dismissWarning,
    resetCheck,
  };
}
