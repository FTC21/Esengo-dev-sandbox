"use client";

import Link from "next/link";
import type { inferRouterOutputs } from "@trpc/server";
import { ChevronRight, SlidersHorizontal } from "lucide-react";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";

type TaskListItem =
  inferRouterOutputs<AppRouter>["capture"]["listMyTasks"]["items"][number];

type UrgencyGroup = "overdue" | "today" | "upcoming";

const SECTION_LABELS: Record<UrgencyGroup, string> = {
  overdue: "En retard",
  today: "Aujourd'hui",
  upcoming: "À venir",
};

const SECTION_ORDER: UrgencyGroup[] = ["overdue", "today", "upcoming"];

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfToday(): Date {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

function getUrgencyGroup(dueDate: Date): UrgencyGroup {
  const start = startOfToday();
  const end = endOfToday();
  if (dueDate < start) return "overdue";
  if (dueDate <= end) return "today";
  return "upcoming";
}

function duePillClasses(group: UrgencyGroup): string {
  switch (group) {
    case "overdue":
      return "bg-[#ffdad6] text-[#ba1a1a]";
    case "today":
      return "bg-[#eaedff] text-[#004ac6]";
    case "upcoming":
      return "bg-[#f2f3ff] text-[#434655]";
  }
}

function titleClasses(group: UrgencyGroup): string {
  const size =
    "truncate text-[clamp(0.8125rem,3.2vw,0.9375rem)] leading-snug tracking-[-0.01em] sm:text-[15px]";
  switch (group) {
    case "overdue":
      return `${size} font-semibold text-[#ba1a1a]`;
    case "today":
      return `${size} font-semibold text-[#131b2e]`;
    case "upcoming":
      return `${size} font-medium text-[#434655]`;
  }
}

function formatDueLabel(dueDate: Date): string {
  const start = startOfToday();
  const end = endOfToday();
  const yesterday = new Date(start);
  yesterday.setDate(yesterday.getDate() - 1);

  if (dueDate >= start && dueDate <= end) return "Aujourd'hui";
  if (dueDate >= yesterday && dueDate < start) return "Hier";
  return dueDate.toLocaleDateString("fr-CI", {
    day: "numeric",
    month: "short",
  });
}

function groupTasksByUrgency(
  items: TaskListItem[],
): Record<UrgencyGroup, TaskListItem[]> {
  const groups: Record<UrgencyGroup, TaskListItem[]> = {
    overdue: [],
    today: [],
    upcoming: [],
  };

  for (const item of items) {
    const due = item.dueDate instanceof Date ? item.dueDate : new Date(item.dueDate);
    groups[getUrgencyGroup(due)].push(item);
  }

  const sortAsc = (a: TaskListItem, b: TaskListItem) => {
    const da = a.dueDate instanceof Date ? a.dueDate : new Date(a.dueDate);
    const db = b.dueDate instanceof Date ? b.dueDate : new Date(b.dueDate);
    return da.getTime() - db.getTime();
  };

  for (const key of SECTION_ORDER) {
    groups[key].sort(sortAsc);
  }

  return groups;
}

function taskCardClasses(group: UrgencyGroup): string {
  const base =
    "flex items-center gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white px-3 py-2.5 transition-colors duration-200 hover:border-[#004ac6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-1 sm:gap-3 sm:px-3.5 sm:py-3";
  if (group === "overdue") {
    return `${base} border-l-[3px] border-l-[#ba1a1a] hover:border-l-[#ba1a1a]`;
  }
  return base;
}

function TaskRow({ task }: { task: TaskListItem }) {
  const dueDate =
    task.dueDate instanceof Date ? task.dueDate : new Date(task.dueDate);
  const group = getUrgencyGroup(dueDate);
  const metadata = task.team?.name ?? task.department?.name ?? "";

  return (
    <Link
      href={`/agent/tasks/${task.id}`}
      className={taskCardClasses(group)}
    >
      <div className="min-w-0 flex-1">
        <p className={titleClasses(group)}>{task.title}</p>
        {metadata ? (
          <p className="mt-0.5 truncate text-[clamp(0.6875rem,2.6vw,0.75rem)] leading-snug text-[#434655] sm:text-xs">
            {metadata}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none sm:px-2.5 sm:py-1 sm:text-[11px] ${duePillClasses(group)}`}
        >
          {formatDueLabel(dueDate)}
        </span>
        <ChevronRight
          className="h-3.5 w-3.5 shrink-0 text-[#434655] sm:h-4 sm:w-4"
          strokeWidth={1.5}
          aria-hidden
        />
      </div>
    </Link>
  );
}

function SkeletonRows() {
  return (
    <div className="flex flex-col gap-2.5 sm:gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white px-3 py-2.5 sm:gap-3 sm:px-3.5 sm:py-3"
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#E2E8F0]" />
            <div className="h-2.5 w-1/2 animate-pulse rounded bg-[#f2f3ff]" />
          </div>
          <div className="h-5 w-14 animate-pulse rounded-full bg-[#f2f3ff]" />
        </div>
      ))}
    </div>
  );
}

export default function TaskListPage() {
  const { data, isPending, isError, refetch } = api.capture.listMyTasks.useQuery({
    page: 1,
    pageSize: 50,
    sortField: "dueDate",
    sortOrder: "asc",
  });

  const groups = data ? groupTasksByUrgency(data.items) : null;

  const showCreateAction = !isPending && !isError;

  return (
    <main
      className="mx-auto w-full max-w-[420px] bg-[#faf8ff] px-4 pb-4 text-[13px] leading-snug text-[#434655] sm:px-5 sm:text-sm"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <header className="relative mb-2 flex items-center justify-center py-1 sm:mb-2.5">
        <h1 className="text-base font-bold tracking-[-0.02em] text-[#131b2e] sm:text-lg">
          Tâches
        </h1>
        <button
          type="button"
          className="absolute right-0 flex size-8 items-center justify-center rounded-md text-[#434655] transition-colors hover:bg-[#f2f3ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-1"
          aria-label="Filtres"
        >
          <SlidersHorizontal className="size-4" strokeWidth={1.5} />
        </button>
      </header>

      {isPending ? (
        <div className="mt-2">
          <SkeletonRows />
        </div>
      ) : null}

      {isError ? (
        <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-800">
          <p>Impossible de charger les tâches.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-2 rounded-full bg-red-700 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-2"
          >
            Réessayer
          </button>
        </div>
      ) : null}

      {!isPending && !isError && data && data.items.length === 0 ? (
        <p className="mt-4 text-xs text-[#434655] sm:text-[13px]">Aucune tâche.</p>
      ) : null}

      {!isPending && !isError && groups ? (
        <div className="space-y-5 sm:space-y-6">
          {SECTION_ORDER.map((sectionKey) => {
            const sectionItems = groups[sectionKey];
            if (sectionItems.length === 0) return null;

            return (
              <section key={sectionKey}>
                <h2
                  className={`mb-2 text-sm font-bold tracking-[-0.02em] sm:mb-2.5 sm:text-base ${
                    sectionKey === "overdue" ? "text-[#ba1a1a]" : "text-[#131b2e]"
                  }`}
                >
                  {SECTION_LABELS[sectionKey]} ({sectionItems.length})
                </h2>
                <div className="flex flex-col gap-2.5 sm:gap-3">
                  {sectionItems.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : null}

      {showCreateAction ? (
        <div className="mt-4 sm:mt-5">
          <Link
            href="/agent/tasks/new"
            className="flex min-h-10 w-full items-center justify-center rounded-full bg-[#004ac6] px-4 py-2 text-[clamp(0.75rem,2.8vw,0.8125rem)] font-semibold text-white transition-colors hover:bg-[#003ea8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-1 sm:text-[13px]"
          >
            + Nouvelle tâche
          </Link>
        </div>
      ) : null}
    </main>
  );
}
