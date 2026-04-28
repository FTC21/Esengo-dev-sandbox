"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { inferRouterInputs } from "@trpc/server";
import { CalendarIcon, Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import type { AppRouter } from "@/server/trpc/router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Feedback = {
  type: "success" | "error";
  message: string;
};

type ClientInteractionFormProps = {
  onSuccess?: () => void;
};

const interactionTypeOptions = [
  { value: "call", label: "Appel" },
  { value: "meeting", label: "Rendez-vous" },
  { value: "visit", label: "Visite" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
] as const;

const sentimentOptions = [
  { value: "1", label: "1 - Tres negatif" },
  { value: "2", label: "2 - Negatif" },
  { value: "3", label: "3 - Neutre" },
  { value: "4", label: "4 - Positif" },
  { value: "5", label: "5 - Tres positif" },
] as const;

function getTimezoneOffsetString(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteMinutes = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, "0");
  const minutes = String(absoluteMinutes % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

function toIsoDate(date: Date): string {
  return date.toISOString().split("T")[0] ?? "";
}

function isPastDate(isoDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selected = new Date(`${isoDate}T00:00:00`);
  return selected.getTime() < today.getTime();
}

const clientInteractionFormSchema = z
  .object({
    clientId: z.string().min(1, { message: "Le client est requis." }),
    interactionType: z.enum(["call", "meeting", "visit", "whatsapp", "email", "sms"], {
      error: () => "Le type d'interaction est requis.",
    }),
    interactionSubject: z.string().max(200, "Le sujet ne peut pas depasser 200 caracteres.").optional(),
    interactionNotes: z.string().max(2000, "Les notes ne peuvent pas depasser 2000 caracteres.").optional(),
    sentimentScore: z.number().int().min(1).max(5).optional(),
    followUpRequired: z.boolean(),
    followUpDate: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (!values.followUpRequired) return;

    if (!values.followUpDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["followUpDate"],
        message: "La date de suivi est requise.",
      });
      return;
    }

    if (isPastDate(values.followUpDate)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["followUpDate"],
        message: "La date de suivi doit etre aujourd'hui ou plus tard.",
      });
    }
  });

type ClientInteractionFormValues = z.infer<typeof clientInteractionFormSchema>;
type SubmitClientInteractionInput = inferRouterInputs<AppRouter>["capture"]["submitClientInteraction"];

export function ClientInteractionForm({ onSuccess }: ClientInteractionFormProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const clientsQuery = api.lookup.listClients.useQuery();

  const form = useForm<ClientInteractionFormValues>({
    resolver: zodResolver(clientInteractionFormSchema),
    mode: "onBlur",
    defaultValues: {
      clientId: "",
      interactionType: undefined,
      interactionSubject: "",
      interactionNotes: "",
      sentimentScore: undefined,
      followUpRequired: false,
      followUpDate: "",
    },
  });

  const submitInteraction = api.capture.submitClientInteraction.useMutation({
    onSuccess: () => {
      setFeedback({ type: "success", message: "Interaction enregistree ✓" });
      form.reset({
        clientId: "",
        interactionType: undefined,
        interactionSubject: "",
        interactionNotes: "",
        sentimentScore: undefined,
        followUpRequired: false,
        followUpDate: "",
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

  const followUpRequired = useWatch({ control: form.control, name: "followUpRequired" });
  const selectedClientId = useWatch({ control: form.control, name: "clientId" });
  const selectedInteractionType = useWatch({ control: form.control, name: "interactionType" });
  const selectedSentimentScore = useWatch({ control: form.control, name: "sentimentScore" });
  const selectedClientName = (clientsQuery.data ?? []).find((client) => client.id === selectedClientId)?.name;
  const selectedInteractionTypeLabel = interactionTypeOptions.find(
    (option) => option.value === selectedInteractionType,
  )?.label;
  const selectedSentimentLabel =
    selectedSentimentScore !== undefined
      ? sentimentOptions.find((option) => Number(option.value) === selectedSentimentScore)?.label
      : undefined;

  const onSubmit = form.handleSubmit((data) => {
    setFeedback(null);
    const payload: SubmitClientInteractionInput = {
      ...data,
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
      clientId: data.clientId,
      interactionSubject: data.interactionSubject || undefined,
      interactionNotes: data.interactionNotes || undefined,
      sentimentScore: data.sentimentScore || undefined,
      followUpDate: data.followUpRequired ? data.followUpDate : undefined,
    };
    submitInteraction.mutate(payload);
  });

  const isSubmitting = submitInteraction.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Journaliser une interaction</CardTitle>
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
            <Label>Client</Label>
            <Controller
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Selectionner un client">{selectedClientName}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {(clientsQuery.data ?? []).map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.clientId ? (
              <p className="text-sm text-red-600">{form.formState.errors.clientId.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Type d&apos;interaction</Label>
            <Controller
              control={form.control}
              name="interactionType"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Selectionner un type">{selectedInteractionTypeLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {interactionTypeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.interactionType ? (
              <p className="text-sm text-red-600">{form.formState.errors.interactionType.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="interactionSubject">Sujet</Label>
            <Input id="interactionSubject" maxLength={200} className="h-12 w-full" {...form.register("interactionSubject")} />
            {form.formState.errors.interactionSubject ? (
              <p className="text-sm text-red-600">{form.formState.errors.interactionSubject.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="interactionNotes">Notes</Label>
            <Textarea
              id="interactionNotes"
              maxLength={2000}
              className="min-h-28 w-full"
              {...form.register("interactionNotes")}
            />
            {form.formState.errors.interactionNotes ? (
              <p className="text-sm text-red-600">{form.formState.errors.interactionNotes.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Sentiment (1-5)</Label>
            <Controller
              control={form.control}
              name="sentimentScore"
              render={({ field }) => (
                <Select
                  value={field.value !== undefined ? String(field.value) : "__none__"}
                  onValueChange={(value) => field.onChange(value === "__none__" ? undefined : Number(value))}
                >
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Selectionner un niveau">{selectedSentimentLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Aucun score</SelectItem>
                    {sentimentOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.sentimentScore ? (
              <p className="text-sm text-red-600">{form.formState.errors.sentimentScore.message}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between">
            <Label htmlFor="followUpRequired">Suivi requis</Label>
            <Controller
              control={form.control}
              name="followUpRequired"
              render={({ field }) => (
                <Switch
                  id="followUpRequired"
                  checked={Boolean(field.value)}
                  onCheckedChange={field.onChange}
                  className="h-6 w-11"
                />
              )}
            />
          </div>

          {followUpRequired ? (
            <div className="space-y-2">
              <Label>Date de suivi</Label>
              <Controller
                control={form.control}
                name="followUpDate"
                render={({ field }) => (
                  <Popover>
                    <PopoverTrigger className="w-full">
                      <div className="flex h-12 w-full items-center justify-start rounded-md border border-input bg-background px-3 text-left text-sm font-normal ring-offset-background hover:bg-accent hover:text-accent-foreground">
                        {field.value
                          ? new Date(`${field.value}T00:00:00`).toLocaleDateString("fr-FR")
                          : "Selectionner une date"}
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
              {form.formState.errors.followUpDate ? (
                <p className="text-sm text-red-600">{form.formState.errors.followUpDate.message}</p>
              ) : null}
            </div>
          ) : null}

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Enregistrement en cours...
              </span>
            ) : (
              "Enregistrer l'interaction"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

