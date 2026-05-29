import { notFound } from "next/navigation";
import Link from "next/link";
import { appRouter } from "@/server/trpc/router";
import { createTRPCContext } from "@/server/trpc/init";
import { EventTimeline } from "@/components/dashboard/event-timeline";

// Server Component per A10. params is a Promise in Next.js 16.
export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Server-side tRPC caller per repo convention (P11/P12 pattern)
  const caller = appRouter.createCaller(await createTRPCContext());

  // Direct-query per WB3 §6.4.8 (entity detail NOT served by T41 feed)
  const task = await caller.capture.getTask({ id }).catch(() => null);
  if (!task) {
    notFound();
  }

  // Fetch timeline (B-17) — wrapped in try/catch; timeline absence should not break page
  const timeline = await caller.analytics
    .getEntityTimeline({
      entityId: id,
      entityType: "task",
      limit: 30,
    })
    .catch(() => null);

  return (
    <main className="mx-auto max-w-[600px] p-4 pb-24">
      {/* Header — entity identity */}
      <header className="mb-4">
        <Link
          href="/agent/tasks"
          className="inline-flex min-h-[48px] items-center text-sm text-blue-600 hover:underline"
        >
          ← Retour aux tâches
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-gray-900">
          {task.title ?? "Tâche"}
        </h1>
        <div className="mt-1 flex flex-wrap gap-2 text-sm">
          {task.priority?.labelFr && (
            <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-1 text-orange-800">
              {task.priority.labelFr}
            </span>
          )}
          {task.status && (
            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 text-gray-700">
              {task.status}
            </span>
          )}
        </div>
      </header>

      {/* Detail grid — French labels per §6.1.10 */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-gray-500">Département</dt>
          <dd className="text-gray-900">{task.department?.name ?? "—"}</dd>

          <dt className="text-gray-500">Équipe</dt>
          <dd className="text-gray-900">{task.team?.name ?? "—"}</dd>

          <dt className="text-gray-500">Assigné à</dt>
          <dd className="text-gray-900">{task.assignedUser?.name ?? "—"}</dd>

          <dt className="text-gray-500">Créé par</dt>
          <dd className="text-gray-900">{task.createdByUser?.name ?? "—"}</dd>

          <dt className="text-gray-500">{"Date d'échéance"}</dt>
          <dd className="text-gray-900">
            {task.dueDate
              ? new Date(task.dueDate).toLocaleDateString("fr-CI", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })
              : "—"}
          </dd>

          {task.description && (
            <>
              <dt className="text-gray-500">Description</dt>
              <dd className="whitespace-pre-wrap text-gray-900">
                {task.description}
              </dd>
            </>
          )}
        </dl>
      </section>

      {/* Event timeline (B-17) */}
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
