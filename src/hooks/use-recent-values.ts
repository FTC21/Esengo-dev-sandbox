"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const MAX_RECENT = 5;
const STORAGE_PREFIX = "bis_rv_";

type UseRecentValuesParams = {
  fieldKey: string;
  userId?: string;
  organizationId?: string;
};

export function useRecentValues({ fieldKey, userId, organizationId }: UseRecentValuesParams) {
  const storageKey = useMemo(
    () => `${STORAGE_PREFIX}${userId ?? "anonymous"}_${organizationId ?? "default"}_${fieldKey}`,
    [fieldKey, organizationId, userId],
  );

  const [recentValues, setRecentValues] = useState<string[]>(() => {
    if (typeof window === "undefined") {
      return [];
    }

    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    } catch {
      return [];
    }
  });

  const loadRecentValues = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) {
        setRecentValues([]);
        return;
      }
      const parsed = JSON.parse(raw);
      setRecentValues(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []);
    } catch {
      setRecentValues([]);
    }
  }, [storageKey]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadRecentValues();

    const onStorage = (event: StorageEvent) => {
      if (event.storageArea === window.sessionStorage && event.key === storageKey) {
        loadRecentValues();
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
    };
  }, [loadRecentValues, storageKey]);

  const addRecentValue = useCallback(
    (value?: string | null) => {
      const normalized = value?.trim();
      if (!normalized || typeof window === "undefined") {
        return;
      }

      try {
        const nextValues = [normalized, ...recentValues.filter((item) => item !== normalized)].slice(0, MAX_RECENT);
        setRecentValues(nextValues);
        window.sessionStorage.setItem(storageKey, JSON.stringify(nextValues));
      } catch {
        // no-op if sessionStorage is unavailable
      }
    },
    [recentValues, storageKey],
  );

  return { recentValues, addRecentValue };
}
