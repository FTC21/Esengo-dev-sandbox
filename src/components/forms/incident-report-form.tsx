"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/trpc";
import { createIncidentSchema, type CreateIncidentInput } from "@/shared/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Feedback = {
  type: "success" | "error";
  message: string;
};

type IncidentReportFormProps = {
  onSuccess?: () => void;
};

const severityOptions = [
  { value: "low", label: "Faible" },
  { value: "medium", label: "Moyenne" },
  { value: "high", label: "Élevée" },
  { value: "critical", label: "Critique" },
] as const;

export function IncidentReportForm({ onSuccess }: IncidentReportFormProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const categoriesQuery = api.lookup.listActivityCategories.useQuery();
  const teamsQuery = api.lookup.listTeams.useQuery();

  const form = useForm<CreateIncidentInput>({
    resolver: zodResolver(createIncidentSchema),
    mode: "onBlur",
    defaultValues: {
      description: "",
      severityLevel: "medium",
      category: "",
      teamId: "",
    },
  });

  const createIncident = api.capture.createIncident.useMutation({
    onSuccess: () => {
      setFeedback({ type: "success", message: "Incident signalé ✓" });
      form.reset({
        description: "",
        severityLevel: "medium",
        category: "",
        teamId: "",
      });
      onSuccess?.();
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "Une erreur est survenue lors du signalement.",
      });
    },
  });

  const onSubmit = (values: CreateIncidentInput) => {
    setFeedback(null);
    createIncident.mutate({
      ...values,
      teamId: values.teamId || undefined,
    });
  };

  const isSubmitting = createIncident.isPending;
  const watchedDescription = useWatch({ control: form.control, name: "description" });
  const watchedSeverityLevel = useWatch({ control: form.control, name: "severityLevel" });
  const watchedCategory = useWatch({ control: form.control, name: "category" });
  const watchedTeamId = useWatch({ control: form.control, name: "teamId" });
  const descriptionLength = watchedDescription?.length ?? 0;
  const selectedSeverityLabel = severityOptions.find(
    (option) => option.value === watchedSeverityLevel,
  )?.label;
  const selectedCategoryLabel =
    (categoriesQuery.data ?? []).find((category) => category.handle === watchedCategory)?.labelFr;
  const selectedTeamName = (teamsQuery.data ?? []).find((team) => team.id === watchedTeamId)?.name;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Signaler un incident</CardTitle>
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
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              autoFocus
              maxLength={2000}
              className="min-h-32 w-full"
              {...form.register("description")}
            />
            <p className="text-xs text-muted-foreground">
              {descriptionLength}/2000 caracteres (minimum 10).
            </p>
            {form.formState.errors.description ? (
              <p className="text-sm text-red-600">{form.formState.errors.description.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Niveau de gravité</Label>
            <Controller
              control={form.control}
              name="severityLevel"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un niveau de gravité">
                      {selectedSeverityLabel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {severityOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.severityLevel ? (
              <p className="text-sm text-red-600">{form.formState.errors.severityLevel.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Catégorie</Label>
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner une catégorie">
                      {selectedCategoryLabel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(categoriesQuery.data ?? []).map((category) => (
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
            <Label>Equipe (optionnel)</Label>
            <Controller
              control={form.control}
              name="teamId"
              render={({ field }) => (
                <Select
                  value={field.value ?? ""}
                  onValueChange={(value) => field.onChange(value === "__none__" ? "" : value)}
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

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Signalement en cours...
              </span>
            ) : (
              "Signaler l'incident"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}


