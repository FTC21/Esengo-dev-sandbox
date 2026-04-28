"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

type ProjectUpdateFormProps = {
  onSuccess?: () => void;
};

const ragOptions = [
  { value: "green", label: "Vert - En bonne voie" },
  { value: "amber", label: "Orange - Attention requise" },
  { value: "red", label: "Rouge - En difficulté" },
] as const;

const projectUpdateFormSchema = z.object({
  projectId: z.string().min(1, { message: "Le projet est requis." }),
  completionPercentage: z.number().min(0).max(100).optional(),
  progressStatusRag: z.enum(["red", "amber", "green"]).optional(),
  progressNotes: z.string().max(2000).optional(),
});

type ProjectUpdateFormValues = z.infer<typeof projectUpdateFormSchema>;

function getTimezoneOffsetString(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteMinutes = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, "0");
  const minutes = String(absoluteMinutes % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

export function ProjectUpdateForm({ onSuccess }: ProjectUpdateFormProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const projectsQuery = api.lookup.listProjects.useQuery();

  const form = useForm<ProjectUpdateFormValues>({
    resolver: zodResolver(projectUpdateFormSchema),
    mode: "onBlur",
    defaultValues: {
      projectId: "",
      completionPercentage: undefined,
      progressStatusRag: undefined,
      progressNotes: "",
    },
  });

  const submitProjectUpdate = api.capture.submitProjectUpdate.useMutation({
    onSuccess: () => {
      setFeedback({ type: "success", message: "Mise à jour enregistrée ✓" });
      form.reset({
        projectId: "",
        completionPercentage: undefined,
        progressStatusRag: undefined,
        progressNotes: "",
      });
      onSuccess?.();
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "Une erreur est survenue lors de l'enregistrement.",
      });
    },
  });

  const selectedProjectId = useWatch({ control: form.control, name: "projectId" });
  const selectedRag = useWatch({ control: form.control, name: "progressStatusRag" });
  const selectedProjectName = (projectsQuery.data ?? []).find((project) => project.id === selectedProjectId)?.name;
  const selectedRagLabel = ragOptions.find((option) => option.value === selectedRag)?.label;

  const onSubmit = form.handleSubmit((data) => {
    setFeedback(null);
    submitProjectUpdate.mutate({
      ...data,
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
      progressNotes: data.progressNotes || undefined,
      progressStatusRag: data.progressStatusRag || undefined,
      completionPercentage:
        data.completionPercentage != null && !Number.isNaN(data.completionPercentage)
          ? data.completionPercentage
          : undefined,
    });
  });

  const isSubmitting = submitProjectUpdate.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Enregistrer une mise à jour projet</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4">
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
            <Label>Projet</Label>
            <Controller
              control={form.control}
              name="projectId"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un projet">{selectedProjectName}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(projectsQuery.data ?? []).map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.projectId ? (
              <p className="text-sm text-red-600">{form.formState.errors.projectId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="completionPercentage">Avancement (%)</Label>
            <Controller
              control={form.control}
              name="completionPercentage"
              render={({ field }) => (
                <Input
                  id="completionPercentage"
                  type="number"
                  min={0}
                  max={100}
                  step="any"
                  className="h-12 w-full"
                  placeholder="0"
                  {...field}
                  onChange={(e) => {
                    const value = e.target.value;
                    field.onChange(value === "" ? undefined : Number(value));
                  }}
                  value={field.value ?? ""}
                />
              )}
            />
            {form.formState.errors.completionPercentage ? (
              <p className="text-sm text-red-600">{form.formState.errors.completionPercentage.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Statut RAG</Label>
            <Controller
              control={form.control}
              name="progressStatusRag"
              render={({ field }) => (
                <Select
                  value={field.value ? field.value : "__none__"}
                  onValueChange={(value) => field.onChange(value === "__none__" ? undefined : value)}
                >
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un statut">{selectedRagLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Aucun statut</SelectItem>
                    {ragOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.progressStatusRag ? (
              <p className="text-sm text-red-600">{form.formState.errors.progressStatusRag.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="progressNotes">Notes d&apos;avancement</Label>
            <Textarea
              id="progressNotes"
              maxLength={2000}
              className="min-h-28 w-full"
              {...form.register("progressNotes")}
            />
            {form.formState.errors.progressNotes ? (
              <p className="text-sm text-red-600">{form.formState.errors.progressNotes.message}</p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Enregistrement en cours...
              </span>
            ) : (
              "Enregistrer la mise à jour"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

