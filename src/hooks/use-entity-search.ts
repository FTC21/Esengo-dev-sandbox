import { useState, useCallback, useRef } from "react";
import { api } from "@/lib/trpc";
import type { SearchSelectOption } from "@/components/forms/search-select";

type EntityType = "client" | "user" | "site" | "property" | "project";

export function useEntitySearch(entityType: EntityType, fallbackOptions: SearchSelectOption[] = []) {
  const [isSearching, setIsSearching] = useState(false);
  const lastQueryRef = useRef("");
  const utils = api.useUtils();

  const search = useCallback(
    async (query: string): Promise<SearchSelectOption[]> => {
      lastQueryRef.current = query;
      const myQuery = query;

      setIsSearching(true);
      try {
        const results = await utils.entitySearch.search.fetch({
          entityType,
          query,
          limit: 10,
        });
        if (lastQueryRef.current !== myQuery) return [];
        return results;
      } catch {
        return fallbackOptions.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()));
      } finally {
        if (lastQueryRef.current === myQuery) {
          setIsSearching(false);
        }
      }
    },
    [entityType, fallbackOptions, utils],
  );

  return { search, isSearching };
}
