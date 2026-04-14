"use client";

type SyncStatus = "pending" | "retrying" | "failed";

const STATUS_CONFIG: Record<
  SyncStatus,
  { icon: string; label: string; className: string }
> = {
  pending: { icon: "⏳", label: "En attente", className: "text-amber-600" },
  retrying: { icon: "🔄", label: "Synchronisation...", className: "text-blue-600" },
  failed: { icon: "❌", label: "Échec", className: "text-red-600" },
};

export function SyncStatusBadge({ status }: { status: SyncStatus }) {
  const config = STATUS_CONFIG[status];

  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${config.className}`}>
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </span>
  );
}
