import Link from "next/link";
import { StaleBadge } from "@/components/dashboard/stale-badge";
import { TrustBanner } from "@/components/dashboard/trust-banner";
import { appRouter } from "@/server/trpc/router";
import { createTRPCContext } from "@/server/trpc/init";

const SEVERITY_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  critical: { bg: "bg-red-50", text: "text-red-800", border: "border-red-200" },
  high: { bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-200" },
  medium: { bg: "bg-yellow-50", text: "text-yellow-800", border: "border-yellow-200" },
  low: { bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200" },
};

const STATUS_LABELS: Record<string, string> = {
  open: "Ouvert",
  acknowledged: "Pris en charge",
  investigating: "En investigation",
  resolved: "Résolu",
};

export default async function SignalConsole({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; id?: string }>;
}) {
  const sp = await searchParams;
  const caller = appRouter.createCaller(await createTRPCContext());
  const status =
    sp.status === "open" ||
    sp.status === "acknowledged" ||
    sp.status === "investigating" ||
    sp.status === "resolved"
      ? sp.status
      : undefined;

  const feed = await caller.analytics.getManagerSignals({
    status,
    limit: 20,
  });
  const trust = await caller.analytics.getReportingTrust();

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Signaux actifs</h1>
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {["all", "open", "acknowledged", "resolved"].map((value) => (
            <Link
              key={value}
              href={value === "all" ? "/manager/signals" : `/manager/signals?status=${value}`}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                (sp.status ?? "all") === value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"
              }`}
            >
              {value === "all" ? "Tous" : STATUS_LABELS[value] ?? value}
            </Link>
          ))}
        </div>
      </div>

      <TrustBanner
        trustState={trust.data.trustState}
        ageMinutes={trust.data.ageMinutes}
        systemSignalCount={trust.data.systemSignalCount}
      />
      <StaleBadge payload={feed} />

      <div className="space-y-3">
        {feed.data.items.map((signal) => {
          const style = SEVERITY_STYLES[signal.severityLevel] ?? SEVERITY_STYLES.medium;
          return (
            <Link
              key={signal.id}
              href={`/manager/signals/${signal.id}`}
              className={`block rounded-lg border px-4 py-3 ${style.bg} ${style.border} hover:opacity-90`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className={`text-sm font-medium ${style.text}`}>{signal.kpiHandle}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {STATUS_LABELS[signal.status] ?? signal.status}
                    {" · "}
                    {new Date(signal.evaluatedAt).toLocaleDateString("fr-CI", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <span className={`rounded px-2 py-1 text-xs font-medium ${style.bg} ${style.text}`}>
                  {signal.severityLevel}
                </span>
              </div>
            </Link>
          );
        })}

        {feed.data.items.length === 0 && <p className="py-8 text-center text-sm text-gray-400">Aucun signal actif</p>}
      </div>

      {feed.data.nextCursor && (
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-400">Plus de résultats disponibles</p>
        </div>
      )}
    </div>
  );
}
