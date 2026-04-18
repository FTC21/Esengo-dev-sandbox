"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Loader2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useRecentSelections } from "@/hooks/use-recent-selections";

export interface SearchSelectOption {
  id: string;
  label: string;
  subtitle?: string;
}

export interface SearchSelectProps {
  entityType: "client" | "user" | "site" | "property" | "project";
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  userId?: string;
  selectedLabel?: string;
  fallbackOptions?: SearchSelectOption[];
  isSearching?: boolean;
  canCreate?: boolean;
  onSearch: (query: string) => Promise<SearchSelectOption[]>;
  onSelect: (option: SearchSelectOption | null) => void;
  onCreate?: (query: string) => void;
  className?: string;
}

export function SearchSelect({
  entityType,
  value,
  placeholder = "Rechercher...",
  disabled = false,
  userId,
  selectedLabel,
  fallbackOptions = [],
  isSearching = false,
  canCreate = false,
  onSearch,
  onSelect,
  onCreate,
  className,
}: SearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchSelectOption[]>([]);
  const [internalSearching, setInternalSearching] = useState(false);
  const { recents, addRecent } = useRecentSelections(entityType, userId);

  const effectiveSearching = isSearching || internalSearching;

  useEffect(() => {
    if (!open) return;
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setInternalSearching(true);
      try {
        const list = await onSearch(query.trim());
        setResults(list);
      } finally {
        setInternalSearching(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [open, query, onSearch]);

  const selectedFromResults = results.find((item) => item.id === value);
  const selectedFromRecents = recents.find((item) => item.id === value);
  const selectedFromFallback = fallbackOptions.find((item) => item.id === value);

  const selectedLabelResolved =
    selectedFromResults?.label ??
    selectedFromRecents?.label ??
    selectedFromFallback?.label ??
    selectedLabel ??
    "";

  const showRecents = query.trim().length === 0 && recents.length > 0;
  const uniqueResults = useMemo(
    () => results.filter((item) => !recents.some((recent) => recent.id === item.id)),
    [recents, results],
  );
  const trimmedQuery = query.trim();
  const remainingChars = Math.max(0, 2 - trimmedQuery.length);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={cn("w-full", className)}>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "min-h-[48px] w-full justify-between px-3 text-left font-normal",
            !selectedLabelResolved && "text-muted-foreground",
          )}
          disabled={disabled}
        >
          <span className="truncate">{selectedLabelResolved || placeholder}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0">
        <Command shouldFilter={false}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <CommandInput
              className="min-h-[48px] pl-9"
              placeholder="Rechercher..."
              value={query}
              onValueChange={setQuery}
            />
          </div>
          <CommandList>
            {showRecents ? (
              <CommandGroup heading="Récents">
                {recents.map((option) => (
                  <CommandItem
                    key={`recent-${option.id}`}
                    value={`recent-${option.id}`}
                    className="min-h-[48px]"
                    onSelect={() => {
                      onSelect(option);
                      addRecent(option);
                      setOpen(false);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", value === option.id ? "opacity-100" : "opacity-0")} />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate">{option.label}</span>
                      {option.subtitle ? (
                        <span className="truncate text-xs text-muted-foreground">{option.subtitle}</span>
                      ) : null}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {showRecents && (trimmedQuery.length >= 2 || uniqueResults.length > 0) ? <CommandSeparator /> : null}

            {trimmedQuery.length >= 2 ? (
              <CommandGroup heading="Résultats">
                {effectiveSearching ? (
                  <div className="flex min-h-[48px] items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Recherche en cours...
                  </div>
                ) : null}

                {!effectiveSearching && uniqueResults.length === 0 ? (
                  <CommandEmpty className="px-3 py-3 text-left">
                    {`Aucun résultat pour "${trimmedQuery}"`}
                  </CommandEmpty>
                ) : null}

                {!effectiveSearching &&
                  uniqueResults.map((option) => (
                    <CommandItem
                      key={option.id}
                      value={option.id}
                      className="min-h-[48px]"
                      onSelect={() => {
                        onSelect(option);
                        addRecent(option);
                        setOpen(false);
                      }}
                    >
                      <Check className={cn("mr-2 h-4 w-4", value === option.id ? "opacity-100" : "opacity-0")} />
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate">{option.label}</span>
                        {option.subtitle ? (
                          <span className="truncate text-xs text-muted-foreground">{option.subtitle}</span>
                        ) : null}
                      </div>
                    </CommandItem>
                  ))}
              </CommandGroup>
            ) : (
              <CommandEmpty className="px-3 py-3 text-left">
                {trimmedQuery.length === 0
                  ? "Saisissez au moins 2 caractères"
                  : `Saisissez encore ${remainingChars} caractère(s)...`}
              </CommandEmpty>
            )}

            {canCreate && trimmedQuery.length >= 2 ? (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value="create"
                    className="min-h-[48px]"
                    onSelect={() => {
                      onCreate?.(trimmedQuery);
                      setOpen(false);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    + Créer
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}

            {value ? (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value="clear"
                    className="min-h-[48px] text-muted-foreground"
                    onSelect={() => {
                      onSelect(null);
                      setOpen(false);
                    }}
                  >
                    Effacer la sélection
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
