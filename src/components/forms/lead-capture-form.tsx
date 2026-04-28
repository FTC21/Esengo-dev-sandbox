"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/trpc";
import { createLeadSchema, type CreateLeadInput } from "@/shared/schemas";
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

type LeadCaptureFormProps = {
  onSuccess?: () => void;
};

const sourceChannelOptions = [
  { value: "call", label: "Appel" },
  { value: "meeting", label: "Rendez-vous" },
  { value: "visit", label: "Visite" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "referral", label: "Recommandation" },
  { value: "walk_in", label: "Passage direct" },
  { value: "website", label: "Site web" },
] as const;

export function LeadCaptureForm({ onSuccess }: LeadCaptureFormProps) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const clientsQuery = api.lookup.listClients.useQuery();

  const form = useForm<CreateLeadInput>({
    resolver: zodResolver(createLeadSchema),
    mode: "onBlur",
    defaultValues: {
      sourceChannel: "",
      clientId: "",
      estimatedDealValue: undefined,
      probability: undefined,
      notes: "",
    },
  });

  const createLead = api.capture.createLead.useMutation({
    onSuccess: () => {
      setFeedback({ type: "success", message: "Prospect saisi ✓" });
      form.reset({
        sourceChannel: "",
        clientId: "",
        estimatedDealValue: undefined,
        probability: undefined,
        notes: "",
      });
      onSuccess?.();
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "Une erreur est survenue lors de la saisie du prospect.",
      });
    },
  });

  const onSubmit = (data: CreateLeadInput) => {
    setFeedback(null);
    createLead.mutate({
      ...data,
      clientId: data.clientId || undefined,
      notes: data.notes || undefined,
      estimatedDealValue: data.estimatedDealValue || undefined,
      probability: data.probability || undefined,
    });
  };

  const selectedSourceChannel = useWatch({ control: form.control, name: "sourceChannel" });
  const selectedClientId = useWatch({ control: form.control, name: "clientId" });
  const selectedSourceChannelLabel = sourceChannelOptions.find(
    (option) => option.value === selectedSourceChannel,
  )?.label;
  const selectedClientName = (clientsQuery.data ?? []).find(
    (client) => client.id === selectedClientId,
  )?.name;
  const isSubmitting = createLead.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Saisie de prospect</CardTitle>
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
            <Label>Canal de source</Label>
            <Controller
              control={form.control}
              name="sourceChannel"
              render={({ field }) => (
                <Select value={field.value ?? ""} onValueChange={field.onChange}>
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Sélectionner un canal">
                      {selectedSourceChannelLabel}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {sourceChannelOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.sourceChannel ? (
              <p className="text-sm text-red-600">{form.formState.errors.sourceChannel.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label>Client (optionnel)</Label>
            <Controller
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <Select
                  value={field.value ?? ""}
                  onValueChange={(value) => field.onChange(value === "__none__" ? "" : value)}
                >
                  <SelectTrigger className="h-12 w-full">
                    <SelectValue placeholder="Aucun client (nouveau prospect)">
                      {selectedClientName}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Aucun client (nouveau prospect)</SelectItem>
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
            <Label htmlFor="estimatedDealValue">Valeur estimée (XOF)</Label>
            <Controller
              control={form.control}
              name="estimatedDealValue"
              render={({ field }) => (
                <Input
                  id="estimatedDealValue"
                  type="number"
                  min={1}
                  step={1}
                  className="h-12 w-full"
                  value={field.value ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    field.onChange(value === "" ? undefined : Number(value));
                  }}
                  onBlur={field.onBlur}
                />
              )}
            />
            {form.formState.errors.estimatedDealValue ? (
              <p className="text-sm text-red-600">
                {form.formState.errors.estimatedDealValue.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="probability">Probabilité (%)</Label>
            <Controller
              control={form.control}
              name="probability"
              render={({ field }) => (
                <Input
                  id="probability"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  className="h-12 w-full"
                  value={field.value ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    field.onChange(value === "" ? undefined : Number(value));
                  }}
                  onBlur={field.onBlur}
                />
              )}
            />
            {form.formState.errors.probability ? (
              <p className="text-sm text-red-600">{form.formState.errors.probability.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              maxLength={2000}
              className="min-h-28 w-full"
              {...form.register("notes")}
            />
            {form.formState.errors.notes ? (
              <p className="text-sm text-red-600">{form.formState.errors.notes.message}</p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-12 w-full" size="lg">
            {isSubmitting ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Saisie en cours...
              </span>
            ) : (
              "Saisir le prospect"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}


