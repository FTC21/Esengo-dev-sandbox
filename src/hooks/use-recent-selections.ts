import { useCallback, useEffect, useMemo, useState } from "react";
import type { SearchSelectOption } from "@/components/forms/search-select";

const MAX_RECENT = 5;
const STORAGE_PREFIX = "bis_recent_";

export function useRecentSelections(entityType: string, userId?: string) {
  const storageKey = useMemo(
    () => `${STORAGE_PREFIX}${userId ?? "anonymous"}_${entityType}`,
    [entityType, userId],
  );
  const [recents, setRecents] = useState<SearchSelectOption[]>([]);

  const loadRecents = useCallback((): SearchSelectOption[] => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SearchSelectOption[];
      return Array.isArray(parsed) ? parsed.slice(0, MAX_RECENT) : [];
    } catch {
      return [];
    }
  }, [storageKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRecents(loadRecents());
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadRecents, storageKey]);

  const addRecent = useCallback(
    (option: SearchSelectOption) => {
      const next = [option, ...recents.filter((item) => item.id !== option.id)].slice(0, MAX_RECENT);
      setRecents(next);
      if (typeof window === "undefined") return;
      try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Graceful degradation when storage is unavailable.
      }
    },
    [recents, storageKey],
  );

  const clearRecents = useCallback(() => {
    setRecents([]);
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // Graceful degradation when storage is unavailable.
    }
  }, [storageKey]);

  return { recents, addRecent, clearRecents };
}
