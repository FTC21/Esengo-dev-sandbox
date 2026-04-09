"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { TaskExecutionForm } from "@/components/forms/task-execution-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/trpc";

const statusColorMap: Record<string, string> = {
  created: "bg-blue-100 text-blue-800",
  active: "bg-green-100 text-green-800",
  paused: "bg-yellow-100 text-yellow-800",
  blocked: "bg-red-100 text-red-800",
  completed: "bg-gray-200 text-gray-800",
  reopened: "bg-purple-100 text-purple-800",
};

function formatDate(value: Date | string): string {
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const taskId = params.id;
  const utils = api.useUtils();

  const taskQuery = api.task.getTask.useQuery(
    { id: taskId },
    {
      enabled: typeof taskId === "string" && taskId.length > 0,
    },
  );

  if (taskQuery.isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="h-10 w-32 animate-pulse rounded-md bg-muted" />
        <Card>
          <CardHeader className="space-y-2">
            <div className="h-7 w-2/3 animate-pulse rounded-md bg-muted" />
            <div className="h-5 w-28 animate-pulse rounded-md bg-muted" />
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="h-4 w-full animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-5/6 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (taskQuery.isError || !taskQuery.data) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link href="/dashboard/tasks" className="block w-full sm:w-auto">
          <Button variant="outline" className="h-12 w-full sm:w-auto">
            Retour aux taches
          </Button>
        </Link>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-red-700">
              {taskQuery.error?.message ?? "Impossible de charger cette tache."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const task = taskQuery.data;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/dashboard/tasks" className="block w-full sm:w-auto">
        <Button variant="outline" className="h-12 w-full sm:w-auto">
          Retour aux taches
        </Button>
      </Link>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <CardTitle className="text-2xl font-semibold">{task.title}</CardTitle>
            <span
              className={`w-fit rounded-full px-2 py-1 text-xs font-medium ${
                statusColorMap[task.status] ?? "bg-gray-100 text-gray-800"
              }`}
            >
              {task.status}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="font-medium">Description:</span> {task.description || "-"}
          </p>
          <p>
            <span className="font-medium">Priorite:</span> {task.priority?.labelFr ?? "-"}
          </p>
          <p>
            <span className="font-medium">Assigne a:</span> {task.assignedUser?.name ?? "-"}
          </p>
          <p>
            <span className="font-medium">Echeance:</span> {formatDate(task.dueDate)}
          </p>
          <p>
            <span className="font-medium">Departement:</span> {task.department?.name ?? "-"}
          </p>
          <p>
            <span className="font-medium">Equipe:</span> {task.team?.name ?? "-"}
          </p>
          <p>
            <span className="font-medium">Creee par:</span> {task.createdByUser?.name ?? "-"}
          </p>
          <p>
            <span className="font-medium">Creee le:</span> {formatDate(task.createdAt)}
          </p>
        </CardContent>
      </Card>

      <TaskExecutionForm
        taskId={task.id}
        taskStatus={task.status}
        onSuccess={() => void utils.task.getTask.invalidate({ id: task.id })}
      />
    </div>
  );
}
