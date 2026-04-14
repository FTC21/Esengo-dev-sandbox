import Link from "next/link";

interface EntityListCardProps {
  href: string;
  title: string;
  subtitle?: string;
  status?: string;
  statusColor?: string;
  rightLabel?: string;
}

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-800",
  in_progress: "bg-blue-100 text-blue-800",
  completed: "bg-gray-100 text-gray-800",
  blocked: "bg-red-100 text-red-800",
  overdue: "bg-red-100 text-red-800",
  pending: "bg-amber-100 text-amber-800",
  open: "bg-blue-100 text-blue-800",
  resolved: "bg-green-100 text-green-800",
  qualified: "bg-green-100 text-green-800",
  disqualified: "bg-gray-100 text-gray-600",
};

/** Reusable entity list card — 48px min height, full-row tappable (§3.4.7) */
export function EntityListCard({
  href,
  title,
  subtitle,
  status,
  statusColor,
  rightLabel,
}: EntityListCardProps) {
  const badgeClass =
    statusColor ?? STATUS_COLORS[status ?? ""] ?? "bg-gray-100 text-gray-700";

  return (
    <Link
      href={href}
      className="flex min-h-[48px] items-center justify-between border-b border-gray-100 bg-white px-4 py-3 active:bg-gray-50"
    >
      <div className="mr-3 min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-gray-900">{title}</p>
        {subtitle ? (
          <p className="mt-0.5 truncate text-xs text-gray-500">{subtitle}</p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {rightLabel ? <span className="text-xs text-gray-400">{rightLabel}</span> : null}
        {status ? (
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeClass}`}>
            {status}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
