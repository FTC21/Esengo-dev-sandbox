"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2 } from "lucide-react";
import { api } from "@/lib/trpc";
import { createTaskSchema, type CreateTaskInput } from "@/shared/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Feedback = {
  type: "success" | "error";
  message: string;
};

type TaskCreationFormProps = {
  onCreated?: () => void;
};

const fallbackActivityCategories = [
  { id: "fallback-payment-follow-up", handle: "payment_follow_up", labelFr: "Suivi de paiement" },
];

function toIsoDate(date: Date): string {
  return date.toISOString().split("T")[0] ?? "";
}

function isPastDate(isoDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selected = new Date(`${isoDate}T00:00:00`);
  return selected.getTime() < today.getTime();
}

export function TaskCreationForm({ onCreated }: TaskCreationFormProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const usersQuery = api.lookup.listUsers.useQuery();
  const prioritiesQuery = api.lookup.listPriorities.useQuery();
  const teamsQuery = api.lookup.listTeams.useQuery();
  const categoriesQuery = api.lookup.listActivityCategories.useQuery();

  const form = useForm<CreateTaskInput>({
    resolver: zodResolver(createTaskSchema),
    mode: "onBlur",
    defaultValues: {
      title: "",
      description: "",
      assignedUserId: "",
      priorityId: "",
      category: "",
      dueDate: "",
      teamId: "",
      estimatedMinutes: undefined,
      isBillable: false,
    },
  });

  const createTask = api.capture.createTask.useMutation({
    onSuccess: () => {
      setFeedback({ type: "success", message: "Tâche créée ✓" });
      form.reset({
        title: "",
        description: "",
        assignedUserId: "",
        priorityId: "",
        category: "",
        dueDate: "",
        teamId: "",
        estimatedMinutes: undefined,
        isBillable: false,
      });
      onCreated?.();
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "Une erreur est survenue lors de la création.",
      });
    },
  });

  const onSubmit = (values: CreateTaskInput) => {
    setFeedback(null);
    createTask.mutate({
      ...values,
      // Convert empty strings to undefined for optional fields.
      description: values.description || undefined,
      teamId: values.teamId || undefined,
      estimatedMinutes: values.estimatedMinutes || undefined,
      workflowTemplateId: values.workflowTemplateId || undefined,
    });
  };

  const isSubmitting = createTask.isPending;
  const assignedUserId = useWatch({ control: form.control, name: "assignedUserId" });
  const priorityId = useWatch({ control: form.control, name: "priorityId" });
  const category = useWatch({ control: form.control, name: "category" });
  const teamId = useWatch({ control: form.control, name: "teamId" });
  const activityCategories = [
    ...(categoriesQuery.data ?? []),
    ...fallbackActivityCategories.filter(
      (fallback) => !(categoriesQuery.data ?? []).some((existing) => existing.handle === fallback.handle),
    ),
  ];
  const selectedAssignedUserName =
    (usersQuery.data ?? []).find((user) => user.id === assignedUserId)?.name;
  const selectedPriorityLabel =
    (prioritiesQuery.data ?? []).find((priority) => priority.id === priorityId)?.labelFr;
  const selectedCategoryLabel =
    activityCategories.find((activityCategory) => activityCategory.handle === category)?.labelFr;
  const selectedTeamName = (teamsQuery.data ?? []).find((team) => team.id === teamId)?.name;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Nouvelle tâche</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {feedback ? (
            <div
              className={`rounded-lg border p-4 text-sm font-medium ${
                feedback.type === "success"
                  ? "border-green-200 bg-green-50 text-green-800"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {feedback.message}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="title">Titre</Label>
            <Input
              id="title"
              autoFocus
              maxLength={200}
              className="h-12 w-full"
              {...form.register("title")}
            />
            {form.formState.errors.title ? (
              <p className="text-sm text-red-600">{form.formState.errors.title.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              maxLength={2000}
              className="min-h-24"
              {...form.register("description")}
            />
            {form.formState.errors.description ? (
              <p className="text-sm text-red-600">{form.formState.errors.description.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Assigné à</Label>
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
            <Label>Priorité</Label>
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
            <Label>Catégorie</Label>
            <Controller
              control={form.control}
              name="category"
              rules={{
                validate: (value) =>
                  (value && value.trim().length > 0) || "La catégorie est requise.",
              }}
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner une catégorie">
                      {selectedCategoryLabel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {activityCategories.map((category) => (
                      <SelectItem key={category.id} value={category.handle}>
                        {category.labelFr}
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
            <Label>Date d&apos;échéance</Label>
            <Controller
              control={form.control}
              name="dueDate"
              rules={{
                validate: (value) =>
                  !value ||
                  !isPastDate(value) ||
                  "La date d&apos;échéance doit être aujourd&apos;hui ou plus tard.",
              }}
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger className="w-full">
                    <div className="flex h-12 w-full items-center justify-start rounded-md border border-input bg-background px-3 text-left text-sm font-normal ring-offset-background hover:bg-accent hover:text-accent-foreground">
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
                      disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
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
                    field.onChange(value === "" ? undefined : Number.parseInt(value, 10));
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
                    <SelectValue placeholder="Sélectionner une équipe">
                      {selectedTeamName}
                    </SelectValue>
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

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Création en cours...
              </span>
            ) : (
              "Créer la tâche"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}


