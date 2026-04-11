"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  taskId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
};

const reopenSchema = z.object({
  reopenReason: z
    .string()
    .min(1, "La raison de la réouverture est requise.")
    .max(1000, "La raison ne peut pas dépasser 1000 caractères."),
  reworkCategory: z.string().max(255, "La catégorie ne peut pas dépasser 255 caractères.").optional(),
});

type ReopenValues = z.infer<typeof reopenSchema>;

function getTimezoneOffsetString(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const h = String(Math.floor(abs / 60)).padStart(2, "0");
  const m = String(abs % 60).padStart(2, "0");
  return `${sign}${h}:${m}`;
}

export function TaskReopenForm({ taskId, open, onOpenChange, onSuccess }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ReopenValues>({
    resolver: zodResolver(reopenSchema),
    mode: "onBlur",
    defaultValues: {
      reopenReason: "",
      reworkCategory: "",
    },
  });

  const mutation = api.capture.submitTaskReopened.useMutation({
    onSuccess: () => {
      setSubmitError(null);
      form.reset();
      onOpenChange(false);
      onSuccess?.();
    },
    onError: (error) => {
      setSubmitError(error.message || "Impossible de réouvrir la tâche.");
    },
  });

  function onSubmit(data: ReopenValues) {
    setSubmitError(null);

    mutation.mutate({
      entityId: taskId,
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
      payload: {
        reopenReason: data.reopenReason,
        reworkCategory: data.reworkCategory?.trim() || undefined,
      },
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Réouvrir la tâche</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {submitError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {submitError}
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="reopenReason">Raison de la réouverture *</Label>
            <Textarea
              id="reopenReason"
              maxLength={1000}
              className="min-h-24 w-full"
              {...form.register("reopenReason")}
            />
            {form.formState.errors.reopenReason ? (
              <p className="text-sm text-red-600">{form.formState.errors.reopenReason.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reworkCategory">Catégorie de reprise (optionnel)</Label>
            <Controller
              control={form.control}
              name="reworkCategory"
              render={({ field }) => (
                <Input
                  id="reworkCategory"
                  className="h-12 w-full"
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
            {form.formState.errors.reworkCategory ? (
              <p className="text-sm text-red-600">{form.formState.errors.reworkCategory.message}</p>
            ) : null}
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
            <Button type="submit" className="h-12 w-full sm:flex-1" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validation...
                </span>
              ) : (
                "Confirmer la réouverture"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
