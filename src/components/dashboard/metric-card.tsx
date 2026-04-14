import { formatNumber, formatPercent, formatXOF } from "@/shared/utils/format";
import Link from "next/link";

interface MetricCardProps {
  label: string;
  value: number | null;
  format: "percent" | "number" | "xof" | "days" | "minutes";
  trend?: string;
  signalState?: "critical" | "high" | "medium" | "low" | null;
  kpiHandle?: string;
}

const signalRing: Record<string, string> = {
  critical: "ring-2 ring-red-500",
  high: "ring-2 ring-amber-500",
  medium: "ring-1 ring-yellow-400",
};

export function MetricCard({ label, value, format, trend, signalState, kpiHandle }: MetricCardProps) {
  const cardClassName = `rounded-lg border border-gray-200 bg-white p-4 ${signalState ? signalRing[signalState] : ""}`;

  if (value === null || value === undefined) {
    const emptyContent = (
      <div className="rounded-lg bg-gray-50 p-4">
        <p className="mb-1 text-xs text-gray-400">{label}</p>
        <p className="text-sm text-gray-400">Pas de données</p>
      </div>
    );

    if (!kpiHandle) return emptyContent;

    return (
      <Link href={`/manager/kpi/${kpiHandle}`} className="block transition-shadow hover:shadow-md">
        {emptyContent}
      </Link>
    );
  }

  const formatted =
    format === "percent"
      ? formatPercent(value)
      : format === "xof"
        ? formatXOF(value)
        : format === "days"
          ? `${formatNumber(value, 0)} j`
          : format === "minutes"
            ? `${formatNumber(value, 0)} min`
            : formatNumber(value);

  const content = (
    <div className={cardClassName}>
      <p className="mb-1 text-xs text-gray-500">{label}</p>
      <div className="flex items-baseline gap-2">
        <p className="text-2xl font-semibold text-gray-900">{formatted}</p>
        {trend && <span className="text-sm text-gray-500">{trend}</span>}
      </div>
    </div>
  );

  if (!kpiHandle) return content;

  return (
    <Link href={`/manager/kpi/${kpiHandle}`} className="block transition-shadow hover:shadow-md">
      {content}
    </Link>
  );
}
