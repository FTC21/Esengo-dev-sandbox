"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/trpc";
import { EntityListSkeleton } from "@/components/feedback/skeletons";
import { TaskCreationForm } from "@/components/forms/task-creation-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PAGE_SIZE = 20;

const statusColorMap: Record<string, string> = {
  created: "bg-blue-100 text-blue-800",
  active: "bg-green-100 text-green-800",
  paused: "bg-yellow-100 text-yellow-800",
  blocked: "bg-red-100 text-red-800",
  completed: "bg-gray-200 text-gray-800",
};

export function TasksPanel() {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [page, setPage] = useState(1);
  const utils = api.useUtils();

  const tasksQuery = api.task.listMyTasks.useQuery({
    page,
    pageSize: PAGE_SIZE,
    sortField: "createdAt",
    sortOrder: "desc",
  });

  const tasks = tasksQuery.data?.items ?? [];
  const hasNextPage = tasksQuery.data?.hasNextPage ?? false;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="hidden text-2xl font-semibold tracking-tight text-foreground md:block">
          Tâches
        </h2>
        <Button
          type="button"
          onClick={() => setIsFormVisible((prev) => !prev)}
          className="h-12 w-full sm:w-auto"
        >
          {isFormVisible ? "Fermer" : "Nouvelle tâche"}
        </Button>
      </div>

      {isFormVisible ? (
        <TaskCreationForm
          onCreated={() => {
            void utils.task.listMyTasks.invalidate();
            setPage(1);
          }}
        />
      ) : null}

      {tasksQuery.isLoading ? <EntityListSkeleton /> : null}

      <div className="space-y-3">
        {tasks.map((task) => (
          <Link href={`/dashboard/tasks/${task.id}`} key={task.id}>
            <Card className="cursor-pointer transition-colors hover:bg-accent/50">
              <CardHeader className="pb-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <CardTitle className="min-w-0 wrap-break-word text-base font-semibold">{task.title}</CardTitle>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      statusColorMap[task.status] ?? "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {task.status}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-muted-foreground">
                <p>Priorité: {task.priority?.labelFr ?? "-"}</p>
                <p>Assigné à: Moi</p>
                <p>
                  Échéance:{" "}
                  {new Date(task.dueDate).toLocaleDateString("fr-FR", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {!tasksQuery.isLoading && tasks.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucune tâche trouvée.</p>
      ) : null}

      {hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full"
          onClick={() => setPage((prev) => prev + 1)}
          disabled={tasksQuery.isFetching}
        >
          {tasksQuery.isFetching ? "Chargement..." : "Charger plus"}
        </Button>
      ) : null}
    </div>
  );
}
