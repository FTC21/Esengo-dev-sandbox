import { notFound } from "next/navigation";
import Link from "next/link";
import { appRouter } from "@/server/trpc/router";
import { createTRPCContext } from "@/server/trpc/init";
import { EventTimeline } from "@/components/dashboard/event-timeline";

export default async function IncidentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const caller = appRouter.createCaller(await createTRPCContext());

  const incident = await caller.capture.getIncident({ id }).catch(() => null);
  if (!incident) {
    notFound();
  }

  const timeline = await caller.analytics
    .getEntityTimeline({
      entityId: id,
      entityType: "incident",
      limit: 30,
    })
    .catch(() => null);

  // Severity color mapping (French Ivorian context)
  const severityStyle: Record<string, string> = {
    low: "bg-green-100 text-green-800",
    medium: "bg-yellow-100 text-yellow-800",
    high: "bg-orange-100 text-orange-800",
    critical: "bg-red-100 text-red-800",
  };

  const severityLabel: Record<string, string> = {
    low: "Faible",
    medium: "Moyen",
    high: "Élevé",
    critical: "Critique",
  };

  return (
    <main className="mx-auto max-w-[600px] p-4 pb-24">
      <header className="mb-4">
        <Link
          href="/agent/incidents"
          className="inline-flex min-h-[48px] items-center text-sm text-blue-600 hover:underline"
        >
          ← Retour aux incidents
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-gray-900">
          {incident.category ?? "Incident"}
        </h1>
        <div className="mt-1 flex flex-wrap gap-2 text-sm">
          {incident.severityLevel && (
            <span
              className={`inline-flex items-center rounded-full px-2 py-1 ${
                severityStyle[incident.severityLevel] ?? "bg-gray-100 text-gray-700"
              }`}
            >
              {severityLabel[incident.severityLevel] ?? incident.severityLevel}
            </span>
          )}
          {incident.status && (
            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 text-gray-700">
              {incident.status}
            </span>
          )}
        </div>
      </header>

      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-gray-500">Département</dt>
          <dd className="text-gray-900">{incident.department?.name ?? "—"}</dd>

          <dt className="text-gray-500">Équipe</dt>
          <dd className="text-gray-900">{incident.team?.name ?? "—"}</dd>

          <dt className="text-gray-500">Catégorie</dt>
          <dd className="text-gray-900">{incident.category ?? "—"}</dd>

          <dt className="text-gray-500">Signalé par</dt>
          <dd className="text-gray-900">
            {incident.reportedByUser?.name ?? "—"}
          </dd>

          <dt className="text-gray-500">Date de signalement</dt>
          <dd className="text-gray-900">
            {incident.createdAt
              ? new Date(incident.createdAt).toLocaleDateString("fr-CI", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "—"}
          </dd>

          {incident.description && (
            <>
              <dt className="text-gray-500">Description</dt>
              <dd className="whitespace-pre-wrap text-gray-900">
                {incident.description}
              </dd>
            </>
          )}
        </dl>
      </section>

      {timeline && timeline.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">
            Historique des événements
          </h2>
          <EventTimeline events={timeline} />
        </section>
      )}
    </main>
  );
}
