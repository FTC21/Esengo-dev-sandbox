"use client";

import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import { updateTaskSchema } from "@/shared/schemas";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  task: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    assignedUserId: string;
    priorityId: string;
    teamId: string | null;
    dueDate: string | Date;
    estimatedMinutes: number | null;
    isBillable: boolean;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

const taskModificationFormSchema = updateTaskSchema.omit({ id: true, status: true }).extend({
  title: z
    .string()
    .min(3, { message: "Le titre doit contenir au moins 3 caractères." })
    .max(200, { message: "Le titre ne peut pas dépasser 200 caractères." }),
  category: z
    .string({ error: "La catégorie est requise." })
    .min(1, { message: "La catégorie est requise." }),
  assignedUserId: z
    .string({ error: "L'utilisateur assigné est requis." })
    .min(1, { message: "L'utilisateur assigné est requis." }),
  priorityId: z
    .string({ error: "La priorité est requise." })
    .min(1, { message: "La priorité est requise." }),
  dueDate: z.iso.date({ error: "Date d'échéance invalide." }),
});

type TaskModificationFormValues = z.infer<typeof taskModificationFormSchema>;

function toIsoDate(value: Date): string {
  return value.toISOString().split("T")[0] ?? "";
}

function normalizeIsoDate(value: Date | string): string {
  if (value instanceof Date) {
    return toIsoDate(value);
  }
  return value.includes("T") ? value.split("T")[0] ?? "" : value;
}

const categoryLabelFallbackMap: Record<string, string> = {
  payment_follow_up: "Suivi de paiement",
};
const fallbackActivityCategories = [
  { id: "fallback-payment-follow-up", handle: "payment_follow_up", labelFr: "Suivi de paiement" },
];

function formatCategoryFallback(value: string | undefined): string {
  if (!value) {
    return "";
  }
  if (categoryLabelFallbackMap[value]) {
    return categoryLabelFallbackMap[value];
  }
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function TaskModificationForm({ task, open, onOpenChange, onSuccess }: Props) {
  const usersQuery = api.lookup.listUsers.useQuery();
  const prioritiesQuery = api.lookup.listPriorities.useQuery();
  const teamsQuery = api.lookup.listTeams.useQuery();
  const categoriesQuery = api.lookup.listActivityCategories.useQuery();

  const form = useForm<TaskModificationFormValues>({
    resolver: zodResolver(taskModificationFormSchema),
    mode: "onBlur",
    values: {
      title: task.title,
      description: task.description ?? "",
      category: task.category,
      assignedUserId: task.assignedUserId,
      priorityId: task.priorityId,
      dueDate: normalizeIsoDate(task.dueDate),
      estimatedMinutes: task.estimatedMinutes ?? undefined,
      isBillable: task.isBillable,
      teamId: task.teamId ?? "",
      departmentId: undefined,
      workflowTemplateId: undefined,
    },
  });

  const updateTask = api.task.updateTask.useMutation({
    onSuccess: () => {
      onOpenChange(false);
      onSuccess?.();
    },
  });

  const assignedUserId = useWatch({ control: form.control, name: "assignedUserId" });
  const priorityId = useWatch({ control: form.control, name: "priorityId" });
  const category = useWatch({ control: form.control, name: "category" });
  const teamId = useWatch({ control: form.control, name: "teamId" });

  const selectedAssignedUserName =
    (usersQuery.data ?? []).find((user) => user.id === assignedUserId)?.name;
  const selectedPriorityLabel =
    (prioritiesQuery.data ?? []).find((priority) => priority.id === priorityId)?.labelFr;
  const activityCategories = [
    ...(categoriesQuery.data ?? []),
    ...fallbackActivityCategories.filter(
      (fallback) => !(categoriesQuery.data ?? []).some((category) => category.handle === fallback.handle),
    ),
  ];
  const selectedCategoryLabel =
    activityCategories.find((activityCategory) => activityCategory.handle === category)?.labelFr;
  const selectedTeamName = (teamsQuery.data ?? []).find((team) => team.id === teamId)?.name;

  function handleSubmit(values: TaskModificationFormValues) {
    updateTask.mutate({
      id: task.id,
      ...values,
      description: values.description || undefined,
      teamId: values.teamId || undefined,
      estimatedMinutes: values.estimatedMinutes || undefined,
      departmentId: undefined,
      workflowTemplateId: undefined,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Modifier la tâche</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          {updateTask.error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {updateTask.error.message || "Impossible de modifier la tâche."}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="title">Titre *</Label>
            <Input id="title" maxLength={200} className="h-12 w-full" {...form.register("title")} />
            {form.formState.errors.title ? (
              <p className="text-sm text-red-600">{form.formState.errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              maxLength={2000}
              className="min-h-24 w-full"
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="text-sm text-red-600">{form.formState.errors.description.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Catégorie *</Label>
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner une catégorie">
                      {selectedCategoryLabel ?? formatCategoryFallback(field.value)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {activityCategories.map((item) => (
                      <SelectItem key={item.id} value={item.handle}>
                        {item.labelFr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.category ? (
              <p className="text-sm text-red-600">{form.formState.errors.category.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Assigné à *</Label>
            <Controller
              control={form.control}
              name="assignedUserId"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un utilisateur">
                      {selectedAssignedUserName}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(usersQuery.data ?? []).map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.assignedUserId ? (
              <p className="text-sm text-red-600">{form.formState.errors.assignedUserId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Priorité *</Label>
            <Controller
              control={form.control}
              name="priorityId"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner une priorité">
                      {selectedPriorityLabel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(prioritiesQuery.data ?? []).map((priority) => (
                      <SelectItem key={priority.id} value={priority.id}>
                        {priority.labelFr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.priorityId ? (
              <p className="text-sm text-red-600">{form.formState.errors.priorityId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Date d&apos;échéance *</Label>
            <Controller
              control={form.control}
              name="dueDate"
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger className="w-full">
                    <div className="flex h-12 w-full cursor-pointer items-center justify-start rounded-md border border-input bg-background px-3 text-left text-sm font-normal hover:bg-accent hover:text-accent-foreground">
                      {field.value
                        ? new Date(`${field.value}T00:00:00`).toLocaleDateString("fr-FR")
                        : "Sélectionner une date"}
                      <CalendarIcon className="ml-auto h-4 w-4 opacity-70" />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-2">
                    <Calendar
                      mode="single"
                      selected={field.value ? new Date(`${field.value}T00:00:00`) : undefined}
                      onSelect={(date) => field.onChange(date ? toIsoDate(date) : "")}
                    />
                  </PopoverContent>
                </Popover>
              )}
            />
            {form.formState.errors.dueDate ? (
              <p className="text-sm text-red-600">{form.formState.errors.dueDate.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="estimatedMinutes">Durée estimée (minutes)</Label>
            <Controller
              control={form.control}
              name="estimatedMinutes"
              render={({ field }) => (
                <Input
                  id="estimatedMinutes"
                  type="number"
                  min={1}
                  step={1}
                  className="h-12 w-full"
                  value={field.value ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "") {
                      field.onChange(undefined);
                      return;
                    }
                    const parsed = Number.parseInt(value, 10);
                    field.onChange(Number.isNaN(parsed) ? undefined : parsed);
                  }}
                  onBlur={field.onBlur}
                />
              )}
            />
            {form.formState.errors.estimatedMinutes ? (
              <p className="text-sm text-red-600">{form.formState.errors.estimatedMinutes.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Équipe (optionnel)</Label>
            <Controller
              control={form.control}
              name="teamId"
              render={({ field }) => (
                <Select
                  value={field.value ?? ""}
                  onValueChange={(value) => {
                    field.onChange(value === "__none__" ? "" : value);
                  }}
                >
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner une équipe">{selectedTeamName}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Aucune équipe</SelectItem>
                    {(teamsQuery.data ?? []).map((team) => (
                      <SelectItem key={team.id} value={team.id}>
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
            <Label htmlFor="isBillable">Facturable</Label>
            <Controller
              control={form.control}
              name="isBillable"
              render={({ field }) => (
                <Switch
                  id="isBillable"
                  checked={Boolean(field.value)}
                  onCheckedChange={field.onChange}
                  className="h-6 w-11"
                />
              )}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full sm:flex-1"
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button type="submit" className="h-12 w-full sm:flex-1" disabled={updateTask.isPending}>
              {updateTask.isPending ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enregistrement...
                </span>
              ) : (
                "Enregistrer"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
