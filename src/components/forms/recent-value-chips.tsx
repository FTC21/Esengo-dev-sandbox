"use client";

import { useRecentValues } from "@/hooks/use-recent-values";

type RecentValueChipsProps = {
  fieldKey: string;
  currentValue?: string | null;
  onSelect: (value: string) => void;
  labelMap?: Record<string, string>;
  userId?: string;
  organizationId?: string;
  visible?: boolean;
};

export function RecentValueChips({
  fieldKey,
  currentValue,
  onSelect,
  labelMap,
  userId,
  organizationId,
  visible = true,
}: RecentValueChipsProps) {
  const { recentValues } = useRecentValues({ fieldKey, userId, organizationId });

  if (!visible || recentValues.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2" role="group" aria-label="Valeurs récentes">
      <p className="text-sm font-medium text-gray-700">Valeurs récentes</p>
      <div className="flex flex-wrap gap-2">
        {recentValues.map((value) => {
          const isSelected = currentValue === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(value)}
              className={`min-h-[48px] rounded-md border px-3 py-2 text-sm transition-colors ${
                isSelected
                  ? "border-blue-300 bg-blue-100 text-blue-900"
                  : "border-gray-200 bg-gray-50 text-gray-800 hover:bg-gray-100"
              }`}
            >
              {labelMap?.[value] ?? value}
            </button>
          );
        })}
      </div>
    </div>
  );
}
