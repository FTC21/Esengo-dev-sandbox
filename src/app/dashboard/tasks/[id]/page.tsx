"use client";

import { use, useState } from "react";
import Link from "next/link";
import { TaskModificationForm } from "@/components/forms/task-modification-form";
import { TaskReopenForm } from "@/components/forms/task-reopen-form";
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

const categoryLabelFallbackMap: Record<string, string> = {
  payment_follow_up: "Suivi de paiement",
};

function formatCategoryLabel(value: string): string {
  if (categoryLabelFallbackMap[value]) {
    return categoryLabelFallbackMap[value];
  }

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const utils = api.useUtils();
  const [isModifyOpen, setIsModifyOpen] = useState(false);
  const [isReopenOpen, setIsReopenOpen] = useState(false);

  const taskQuery = api.task.getTask.useQuery(
    { id },
    {
      enabled: typeof id === "string" && id.length > 0,
    },
  );
  const categoriesQuery = api.lookup.listActivityCategories.useQuery();

  if (taskQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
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
      <div className="mx-auto w-full max-w-3xl space-y-4">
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
  const categoryLabel =
    categoriesQuery.data?.find((category) => category.handle === task.category)?.labelFr ??
    formatCategoryLabel(task.category);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/dashboard/tasks" className="block w-full sm:w-auto">
          <Button variant="outline" className="h-12 w-full sm:w-auto">
            Retour aux taches
          </Button>
        </Link>
        {task.status !== "completed" && task.status !== "cancelled" ? (
          <Button
            variant="outline"
            className="h-12 w-full sm:w-auto"
            onClick={() => setIsModifyOpen(true)}
          >
            Modifier
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <CardTitle className="wrap-break-word text-2xl font-semibold">{task.title}</CardTitle>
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
          <p className="wrap-break-word">
            <span className="font-medium">Description:</span> {task.description || "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Priorite:</span> {task.priority?.labelFr ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Categorie:</span> {categoryLabel}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Assigne a:</span> {task.assignedUser?.name ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Echeance:</span> {formatDate(task.dueDate)}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Departement:</span> {task.department?.name ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Equipe:</span> {task.team?.name ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Creee par:</span> {task.createdByUser?.name ?? "-"}
          </p>
          <p className="wrap-break-word">
            <span className="font-medium">Creee le:</span> {formatDate(task.createdAt)}
          </p>
        </CardContent>
      </Card>

      {task.status === "completed" ? (
        <Button variant="outline" className="h-12 w-full" onClick={() => setIsReopenOpen(true)}>
          Réouvrir
        </Button>
      ) : null}

      <TaskExecutionForm
        taskId={task.id}
        taskStatus={task.status}
        onSuccess={() => void utils.task.getTask.invalidate({ id: task.id })}
      />

      <TaskModificationForm
        task={task}
        open={isModifyOpen}
        onOpenChange={setIsModifyOpen}
        onSuccess={() => void utils.task.getTask.invalidate({ id: task.id })}
      />

      <TaskReopenForm
        taskId={task.id}
        open={isReopenOpen}
        onOpenChange={setIsReopenOpen}
        onSuccess={() => void utils.task.getTask.invalidate({ id: task.id })}
      />
    </div>
  );
}
