"use client";

import type { ElementType } from "react";
import { Check, Clock, RotateCw, Save, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SyncState } from "@/shared/types/trust";

const SYNC_CONFIG: Record<
  SyncState,
  {
    Icon: ElementType;
    label: string;
    colorClass: string;
    animate?: "pulse" | "spin";
  }
> = {
  success: {
    Icon: Check,
    label: "Soumis",
    colorClass: "text-[var(--sync-success)]",
  },
  pending: {
    Icon: Clock,
    label: "En attente de connexion",
    colorClass: "text-[var(--sync-pending)]",
    animate: "pulse",
  },
  retrying: {
    Icon: RotateCw,
    label: "Nouvelle tentative...",
    colorClass: "text-[var(--sync-pending)]",
    animate: "spin",
  },
  failed: {
    Icon: XCircle,
    label: "Échec — Réessayer",
    colorClass: "text-[var(--sync-failed)]",
  },
  draft: {
    Icon: Save,
    label: "Brouillon sauvegardé",
    colorClass: "text-[var(--sync-draft)]",
  },
};

export interface SyncStatusBadgeProps {
  state: SyncState;
  onRetry?: () => void;
  compact?: boolean;
}

export function SyncStatusBadge({
  state,
  onRetry,
  compact = false,
}: SyncStatusBadgeProps) {
  const config = SYNC_CONFIG[state];
  const showRetry = state === "failed" && onRetry && !compact;

  return (
    <div className={cn("inline-flex items-center gap-1.5", config.colorClass)}>
      <config.Icon
        className={cn(
          "h-4 w-4",
          config.animate === "pulse" && "animate-pulse",
          config.animate === "spin" && "animate-spin",
        )}
      />
      {!compact && <span className="text-xs font-medium">{config.label}</span>}
      {showRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="flex min-h-[48px] min-w-[48px] items-center justify-center text-xs underline"
        >
          Réessayer
        </button>
      )}
    </div>
  );
}
