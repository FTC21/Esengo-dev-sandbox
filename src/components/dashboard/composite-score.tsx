interface CompositeScoreProps {
  label: string;
  value: number | null;
  maxValue?: number;
  trend?: string;
  signalState?: "critical" | "high" | "medium" | "low" | null;
}

function scoreColor(value: number): string {
  if (value >= 80) return "text-green-600";
  if (value >= 60) return "text-amber-600";
  return "text-red-600";
}

function barColor(value: number): string {
  if (value >= 80) return "bg-green-500";
  if (value >= 60) return "bg-amber-500";
  return "bg-red-500";
}

export function CompositeScore({ label, value, maxValue = 100, trend, signalState }: CompositeScoreProps) {
  if (value === null || value === undefined) {
    return (
      <div className="rounded-lg bg-gray-50 p-4">
        <p className="mb-1 text-xs text-gray-400">{label}</p>
        <p className="text-sm text-gray-400">Pas de données</p>
      </div>
    );
  }

  const pct = Math.min((value / maxValue) * 100, 100);
  const ringClass =
    signalState === "critical"
      ? "ring-2 ring-red-500"
      : signalState === "high"
        ? "ring-2 ring-amber-500"
        : "";

  return (
    <div className={`rounded-lg border border-gray-200 bg-white p-4 ${ringClass}`}>
      <p className="mb-2 text-xs text-gray-500">{label}</p>
      <p className={`text-3xl font-bold ${scoreColor(value)}`}>
        {Math.round(value)}
        <span className="text-sm font-normal text-gray-400">/{maxValue}</span>
        {trend && trend !== "—" && <span className="ml-2 text-sm font-normal">{trend}</span>}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
        <div className={`h-full rounded-full ${barColor(value)}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
