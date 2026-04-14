import Link from "next/link";
import { EventTimeline } from "@/components/dashboard/event-timeline";
import { appRouter } from "@/server/trpc/router";
import { createTRPCContext } from "@/server/trpc/init";

const STATUS_LABELS: Record<string, string> = {
  open: "Ouvert",
  acknowledged: "Pris en charge",
  investigating: "En investigation",
  resolved: "Résolu",
};

export default async function SignalDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const caller = appRouter.createCaller(await createTRPCContext());
  const item = await caller.analytics.getSignalById({ id });

  if (!item) {
    return (
      <div className="py-12 text-center">
        <h1 className="text-lg font-semibold text-gray-900">Signal introuvable</h1>
        <Link href="/manager/signals" className="mt-2 inline-block text-sm text-blue-600 hover:text-blue-800">
          ← Retour aux signaux
        </Link>
      </div>
    );
  }

  let timeline: Awaited<ReturnType<typeof caller.analytics.getEntityTimeline>> = [];
  if (
    item.scopeKey &&
    (item.scopeLevel === "task" ||
      item.scopeLevel === "incident" ||
      item.scopeLevel === "lead" ||
      item.scopeLevel === "opportunity")
  ) {
    try {
      timeline = await caller.analytics.getEntityTimeline({
        entityId: item.scopeKey,
        entityType: item.scopeLevel,
      });
    } catch {
      timeline = [];
    }
  }

  return (
    <div>
      <Link href="/manager/signals" className="mb-4 inline-block text-sm text-blue-600 hover:text-blue-800">
        ← Retour aux signaux
      </Link>

      <h1 className="mb-4 text-xl font-semibold text-gray-900">Détail du signal</h1>

      <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4">
        <dl className="grid grid-cols-2 gap-y-3 text-sm">
          <dt className="text-gray-500">KPI</dt>
          <dd className="font-medium text-gray-900">{item.kpiHandle}</dd>
          <dt className="text-gray-500">Sévérité</dt>
          <dd className="text-gray-900">{item.severityLevel}</dd>
          <dt className="text-gray-500">Statut</dt>
          <dd className="text-gray-900">{STATUS_LABELS[item.status] ?? item.status}</dd>
          <dt className="text-gray-500">Évalué le</dt>
          <dd className="text-gray-900">
            {new Date(item.evaluatedAt).toLocaleDateString("fr-CI", {
              day: "2-digit",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </dd>
          {item.kpiValue !== null && (
            <>
              <dt className="text-gray-500">Valeur KPI</dt>
              <dd className="text-gray-900">{Number(item.kpiValue).toFixed(1)}</dd>
            </>
          )}
          {item.thresholdValue !== null && (
            <>
              <dt className="text-gray-500">Seuil</dt>
              <dd className="text-gray-900">{Number(item.thresholdValue).toFixed(1)}</dd>
            </>
          )}
        </dl>
      </div>

      {timeline.length > 0 && <EventTimeline events={timeline} />}

      {item.kpiHandle && (
        <div className="mt-6 border-t border-gray-200 pt-4">
          <Link
            href={`/manager/kpi/${item.kpiHandle}`}
            className="inline-flex items-center gap-2 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
          >
            Voir l&apos;historique de la performance →
          </Link>
        </div>
      )}
    </div>
  );
}
