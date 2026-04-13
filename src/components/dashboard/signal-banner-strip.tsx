import Link from "next/link";

interface Signal {
  id: string;
  kpiHandle: string;
  signalHandle: string;
  severityLevel: string;
  kpiValue: number | null;
  thresholdValue: number;
}

const bannerStyles: Record<string, { bg: string; text: string; border: string }> = {
  critical: { bg: "bg-red-50", text: "text-red-800", border: "border-red-200" },
  high: { bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200" },
  medium: { bg: "bg-yellow-50", text: "text-yellow-800", border: "border-yellow-200" },
};

const kpiLabels: Record<string, string> = {
  kpi_task_completion_rate: "Taux de completion",
  kpi_attendance_rate: "Taux de presence",
  kpi_sla_compliance_rate: "Conformite SLA",
  kpi_rework_rate: "Taux de reprise",
  kpi_incident_rate: "Taux d'incidents",
  kpi_data_quality_score: "Qualite des donnees",
  kpi_blocked_time_ratio: "Ratio de blocage",
  kpi_mttr: "Temps moyen de resolution",
  kpi_win_rate: "Taux de conversion",
  kpi_ingestion_latency: "Latence d'ingestion",
  system_refresh: "Rafraichissement systeme",
  system_stale_data: "Donnees obsolete",
};

export function SignalBannerStrip({ signals }: { signals: Signal[] }) {
  if (!signals || signals.length === 0) return null;

  const visible = signals.slice(0, 3);
  const overflow = signals.length - 3;

  return (
    <div className="mb-6 space-y-2">
      {visible.map((signal) => {
        const style = bannerStyles[signal.severityLevel] ?? bannerStyles.medium;
        const label = kpiLabels[signal.kpiHandle] ?? signal.kpiHandle;

        return (
          <Link
            key={signal.id}
            href={`/manager/signals?id=${signal.id}`}
            className={`block w-full rounded-lg border px-4 py-3 text-sm hover:opacity-90 ${style.bg} ${style.border} ${style.text}`}
          >
            <span className="font-medium">{label}</span>
            <span className="ml-2">- seuil depasse</span>
          </Link>
        );
      })}
      {overflow > 0 && (
        <Link href="/manager/signals" className="block py-1 text-center text-sm text-gray-500 hover:text-gray-700">
          +{overflow} autres alertes
        </Link>
      )}
    </div>
  );
}
